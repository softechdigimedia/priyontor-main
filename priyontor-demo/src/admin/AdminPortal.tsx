import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowUpRight, BadgePercent, Boxes, Check, ChevronDown, ChevronLeft, ChevronRight,
  ClipboardList, CreditCard, FolderTree, Gem, LayoutDashboard, LogOut, Mail, Menu, Package, Pencil,
  Plus, Search, Settings, ShieldCheck, ShoppingBag, Star, Tags, Users, X, Image, RefreshCw,
} from 'lucide-react';
import { supabase } from '../integrations/supabase/client';

type Section = 'overview' | 'products' | 'categories' | 'collections' | 'orders' | 'customers' | 'contacts' | 'campaigns' | 'reviews' | 'coupons' | 'settings';
const nav: { id: Section; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: FolderTree },
  { id: 'collections', label: 'Collections', icon: Boxes },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'contacts', label: 'Enquiries', icon: Mail },
  { id: 'campaigns', label: 'Campaigns', icon: Image },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'coupons', label: 'Coupons', icon: BadgePercent },
  { id: 'settings', label: 'Store settings', icon: Settings },
];
const money = (n: any) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(n || 0));
const date = (v: any) => v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const titleCase = (s: string) => s.replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase());

export default function AdminPortal() {
  const [session, setSession] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [userRole, setUserRole] = useState<'admin' | 'manager' | null>(null);
  const isManager = userRole === 'manager';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [section, setSection] = useState<Section>('overview');
  const [mobileNav, setMobileNav] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<any[]>([]);
  const [stats, setStats] = useState({ products: 0, orders: 0, customers: 0, revenue: 0, pending: 0, enquiries: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingRow, setEditingRow] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<{table:string; id:string; label:string} | null>(null);
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [productImages, setProductImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [existingProductImages, setExistingProductImages] = useState<any[]>([]);
  const [loadingProductImages, setLoadingProductImages] = useState(false);

  useEffect(() => () => {
    imagePreviews.forEach((preview) => URL.revokeObjectURL(preview));
  }, [imagePreviews]);

  const handleProductImageSelection = (fileList: FileList | null) => {
    const selected = Array.from(fileList || []);
    const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
    const maxFiles = 8;
    const maxBytes = 10 * 1024 * 1024;
    const invalidType = selected.find((file) => !allowedTypes.has(file.type));
    if (invalidType) {
      setError(`Unsupported image format for "${invalidType.name}". Please use JPG, PNG or WEBP.`);
      return;
    }
    const oversized = selected.find((file) => file.size > maxBytes);
    if (oversized) {
      setError(`"${oversized.name}" exceeds the 10 MB per-image limit.`);
      return;
    }
    if (selected.length > maxFiles) {
      setError(`You can upload up to ${maxFiles} images per product at a time.`);
      return;
    }
    setError('');
    setProductImages(selected);
    setImagePreviews(selected.map((file) => URL.createObjectURL(file)));
  };

  const verify = useCallback(async (current: any) => {
    if (!current?.user) { setAllowed(false); setUserRole(null); setAuthChecked(true); return; }
    const { data, error: roleError } = await supabase.from('user_roles').select('role').eq('user_id', current.user.id);
    if (roleError) { setAuthError('Unable to verify account permissions. Please try again.'); setAllowed(false); setUserRole(null); setAuthChecked(true); return; }
    const roles = (data || []).map((r: any) => r.role);
    const assignedRole = roles.includes('admin') ? 'admin' : roles.includes('manager') ? 'manager' : null;
    const permitted = assignedRole !== null;
    setUserRole(assignedRole);
    setAllowed(permitted); setAuthChecked(true);
    if (!permitted) setAuthError('This account does not have an admin or manager role. Ask an existing administrator to grant access.');
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); verify(data.session); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next); setAuthChecked(false); setAuthError(''); verify(next);
    });
    return () => listener.subscription.unsubscribe();
  }, [verify]);

  const loadOverview = useCallback(async () => {
    setLoading(true); setError('');
    const [p, o, c, e] = await Promise.all([
      supabase.from('products').select('id', { count: 'exact', head: true }),
      supabase.from('orders').select('id,total_amount,status', { count: 'exact' }),
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('contact_inquiries').select('id', { count: 'exact', head: true }),
    ]);
    const failed = [p.error, o.error, c.error, e.error].find(Boolean);
    if (failed) setError(failed.message);
    const orders = o.data || [];
    setStats({
      products: p.count || 0, orders: o.count || 0, customers: c.count || 0,
      revenue: orders.filter((x: any) => !['cancelled', 'refunded'].includes(x.status)).reduce((sum: number, x: any) => sum + Number(x.total_amount || 0), 0),
      pending: orders.filter((x: any) => ['pending', 'confirmed', 'processing'].includes(x.status)).length,
      enquiries: e.count || 0,
    });
    setRows(orders.slice(0, 6));
    setLoading(false);
  }, []);

  const tableFor: Record<Exclude<Section, 'overview' | 'settings'>, string> = {
    products: 'products', categories: 'categories', collections: 'collections', orders: 'orders',
    customers: 'profiles', contacts: 'contact_inquiries', campaigns: 'banners', reviews: 'reviews', coupons: 'coupons',
  };
  const loadSection = useCallback(async () => {
    if (userRole === 'manager' && ['overview', 'coupons', 'settings'].includes(section)) { setSection('products'); return; }
    if (section === 'overview') { await loadOverview(); return; }
    if (section === 'settings') { setRows([]); return; }
    setLoading(true); setError('');
    let query: any = supabase.from(tableFor[section as keyof typeof tableFor]).select('*').order('created_at', { ascending: false }).limit(150);
    if (section === 'products') query = query.select(isManager ? 'id,name,slug,description,short_description,sku,category_id,collection_id,material,weight,weight_unit,purity,stone_type,stone_weight,dimensions,stock_quantity,low_stock_threshold,status,is_featured,is_bestseller,is_new_arrival,meta_title,meta_description,tags,created_at,updated_at,categories(name),collections(name)' : 'id,name,slug,description,short_description,sku,base_price,sale_price,category_id,collection_id,material,weight,weight_unit,purity,stone_type,stone_weight,dimensions,stock_quantity,low_stock_threshold,status,is_featured,is_bestseller,is_new_arrival,meta_title,meta_description,tags,created_at,updated_at,categories(name),collections(name)').order('created_at', { ascending: false }).limit(150);
    if (section === 'orders') {
      if (userRole === 'manager') {
        const { data, error: queryError } = await supabase.rpc('manager_list_orders');
        if (queryError) setError(queryError.message);
        setRows(data || []); setLoading(false); return;
      }
      query = query.select('*').order('created_at', { ascending: false }).limit(150);
    }
    if (section === 'reviews') query = query.select('*, products(name)').order('created_at', { ascending: false }).limit(150);
    const { data, error: queryError } = await query;
    if (queryError) setError(queryError.message);
    setRows(data || []); setLoading(false);
  }, [section, loadOverview, userRole]);
  useEffect(() => { if (allowed) loadSection(); }, [allowed, loadSection]);
  useEffect(() => { if (isManager && ['overview','coupons','settings'].includes(section)) setSection('products'); }, [isManager, section]);

  const filtered = useMemo(() => rows.filter(r => JSON.stringify(r).toLowerCase().includes(search.toLowerCase())), [rows, search]);
  const signIn = async (ev: React.FormEvent) => {
    ev.preventDefault(); setAuthError('');
    const { data, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
    if (loginError) setAuthError(loginError.message);
    else { setSession(data.session); await verify(data.session); }
  };
  const signOut = async () => { await supabase.auth.signOut(); setAllowed(false); setUserRole(null); setSession(null); };
  const notify = (msg: string) => { setNotice(msg); window.setTimeout(() => setNotice(''), 3200); };
  const audit = async (action: string, entityType: string, entityId?: string, details: any = {}) => {
    if (!session?.user?.id) return;
    await supabase.from('admin_audit_logs').insert({
      actor_user_id: session.user.id, action, entity_type: entityType, entity_id: entityId || null, details,
    });
  };
  const createLabels: Record<string, string[]> = {
    products: ['name','slug','description','short_description','base_price','sale_price','sku','stock_quantity','status','category_id','collection_id','material','purity','weight','weight_unit','is_featured','is_bestseller','is_new_arrival'],
    categories: ['name','slug','description','image_url','display_order'],
    collections: ['name','slug','description','image_url','display_order'],
    coupons: ['code','description','discount_type','discount_value','min_order_amount','usage_limit','expires_at'],
    campaigns: ['title','subtitle','image_url','link_url','button_text','position','display_order'],
  };
  const createRow = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');

    const table = tableFor[section as keyof typeof tableFor];
    const payload = { ...form };
    if (section === 'products') ['id','created_at','updated_at','categories','collections'].forEach(key => delete payload[key]);
    ['base_price','sale_price','stock_quantity','display_order','discount_value','min_order_amount','usage_limit'].forEach(k => {
      if (payload[k] === '' || payload[k] === undefined) delete payload[k];
      else if (payload[k] !== undefined) payload[k] = Number(payload[k]);
    });
    if (section === 'campaigns' || section === 'categories' || section === 'collections') payload.is_active = true;
    if (section === 'coupons') payload.is_active = true;

    try {
      if (section === 'products') {
        let productId = editingRow?.id;
        if (editingRow) {
          const { error: updateError } = await supabase.from('products').update(payload).eq('id', editingRow.id);
          if (updateError) throw new Error(`Product details could not be saved: ${updateError.message}`);
        } else {
          const { data: createdProduct, error: insertError } = await supabase.from('products').insert(payload).select('id').single();
          if (insertError || !createdProduct) throw new Error(`Product could not be created: ${insertError?.message || 'No product ID was returned.'}`);
          productId = createdProduct.id;
        }

        if (productImages.length) {
          if (!productId) throw new Error('The product was saved, but its ID was not available for image upload.');
          const bucket = supabase.storage.from('product-images');
          const uploadedPaths: string[] = [];
          const imageRows: any[] = [];
          const { data: currentImages, error: currentImagesError } = await supabase
            .from('product_images')
            .select('id, is_primary, display_order')
            .eq('product_id', productId)
            .order('display_order', { ascending: true });
          if (currentImagesError) throw new Error(`Could not check existing product images: ${currentImagesError.message}`);
          const alreadyHasPrimary = (currentImages || []).some((image: any) => image.is_primary);
          const nextDisplayOrder = (currentImages || []).reduce(
            (max: number, image: any) => Math.max(max, Number(image.display_order || 0) + 1),
            0,
          );
          const extensionByType: Record<string, string> = {
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/webp': 'webp',
          };

          try {
            for (let index = 0; index < productImages.length; index++) {
              const file = productImages[index];
              const extension = extensionByType[file.type];
              if (!extension) throw new Error(`Unsupported image format: ${file.name}`);
              const path = `products/${productId}/${crypto.randomUUID()}.${extension}`;
              const { error: uploadError } = await bucket.upload(path, file, {
                cacheControl: '3600',
                upsert: false,
                contentType: file.type,
              });
              if (uploadError) throw new Error(uploadError.message);
              uploadedPaths.push(path);

              const { data: publicData } = bucket.getPublicUrl(path);
              if (!publicData?.publicUrl) throw new Error(`Could not create a public URL for ${file.name}.`);
              imageRows.push({
                product_id: productId,
                image_url: publicData.publicUrl,
                alt_text: `${payload.name || 'Product'} image ${index + 1}`,
                is_primary: !alreadyHasPrimary && index === 0,
                display_order: nextDisplayOrder + index,
              });
            }

            const { error: imageError } = await supabase.from('product_images').insert(imageRows);
            if (imageError) throw new Error(`Image files uploaded, but image records could not be saved: ${imageError.message}`);
          } catch (imageUploadError: any) {
            // Avoid leaving unreferenced objects in Storage when an upload or DB insert fails.
            if (uploadedPaths.length) {
              const { error: cleanupError } = await bucket.remove(uploadedPaths);
              if (cleanupError) {
                throw new Error(`${imageUploadError.message}. Storage cleanup also failed: ${cleanupError.message}. Remove these orphaned files from the product-images bucket if needed.`);
              }
            }
            throw new Error(`Product details were saved, but image upload failed: ${imageUploadError?.message || 'Unknown storage error'}. Check that the product-images bucket and authenticated staff Storage policies are deployed.`);
          }
        }
      } else if (editingRow) {
        const { error: updateError } = await supabase.from(table).update(payload).eq('id', editingRow.id);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase.from(table).insert(payload);
        if (insertError) throw insertError;
      }

      const wasEditing = !!editingRow;
      await audit(wasEditing ? 'update' : 'create', section, editingRow?.id, payload);
      setShowForm(false);
      setForm({});
      setEditingRow(null);
      setProductImages([]);
      setImagePreviews([]);
      setExistingProductImages([]);
      notify(`${titleCase(section)} ${wasEditing ? 'updated' : 'created'}`);
      await loadSection();
    } catch (saveError: any) {
      setError(saveError?.message || 'The changes could not be saved. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const updateRow = async (table: string, id: string, patch: any) => {
    if (isManager && table === 'orders') {
      const { error: updateError } = await supabase.rpc('manager_update_order_status', { _order_id: id, _status: patch.status });
      if (updateError) setError(updateError.message); else { await audit('update_status', table, id, { status: patch.status }); notify('Order status updated'); loadSection(); }
      return;
    }
    const { error: updateError } = await supabase.from(table).update(patch).eq('id', id);
    if (updateError) setError(updateError.message); else { await audit('update', table, id, patch); notify('Changes saved'); loadSection(); }
  };
  const removeRow = async (table: string, id: string) => {
    if (isManager && ['orders','coupons','tax_settings','shipping_settings','transactions','order_items'].includes(table)) { setError('Your manager role cannot perform this financial or restricted action.'); setDeleteTarget(null); return; }
    const { error: deleteError } = await supabase.from(table).delete().eq('id', id);
    if (deleteError) setError(deleteError.message); else { await audit('delete', table, id); notify('Item deleted'); loadSection(); }
    setDeleteTarget(null);
  };
  const openEditProduct = async (row: any) => {
    setEditingRow(row);
    setForm({ ...row });
    setProductImages([]);
    setImagePreviews([]);
    setExistingProductImages([]);
    setShowForm(true);
    setLoadingProductImages(true);
    const { data, error: imagesError } = await supabase
      .from('product_images')
      .select('id, image_url, alt_text, is_primary, display_order')
      .eq('product_id', row.id)
      .order('display_order', { ascending: true });
    if (imagesError) {
      setError(`Product details loaded, but its saved images could not be loaded: ${imagesError.message}`);
    } else {
      setExistingProductImages(data || []);
    }
    setLoadingProductImages(false);
  };

  if (!authChecked) return <div className="min-h-screen grid place-items-center bg-[#FDF3DC] text-[#4A0D1B]">Preparing secure admin access…</div>;
  if (!session) return <div className="min-h-screen bg-[#FDF3DC] flex items-center justify-center p-5"><form onSubmit={signIn} className="w-full max-w-md bg-[#FFFAEF] border border-[#DFCCA6] p-8 shadow-xl">
    <div className="text-center mb-8"><div className="font-editorial text-3xl text-[#4A0D1B]">Priyontor</div><p className="text-[10px] tracking-[.28em] uppercase text-[#8A6A35] mt-2">Administration</p></div>
    <h1 className="font-editorial text-2xl text-[#241214] mb-2">Welcome back</h1><p className="text-sm text-[#806B61] mb-6">Sign in with your store administrator account.</p>
    <label className="block text-xs uppercase tracking-wider mb-2 text-[#5E4346]">Email</label><input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="w-full mb-4 border border-[#DFCCA6] bg-white px-3 py-3 text-sm outline-none focus:border-[#4A0D1B]" />
    <label className="block text-xs uppercase tracking-wider mb-2 text-[#5E4346]">Password</label><input required type="password" value={password} onChange={e=>setPassword(e.target.value)} className="w-full mb-5 border border-[#DFCCA6] bg-white px-3 py-3 text-sm outline-none focus:border-[#4A0D1B]" />
    {authError && <p className="text-sm text-red-700 mb-4">{authError}</p>}<button className="w-full bg-[#4A0D1B] text-[#FDF3DC] py-3 text-xs uppercase tracking-[.2em] hover:bg-[#2F0710]">Sign in securely</button>
    <a href="/" className="block text-center text-xs text-[#806B61] mt-6 hover:text-[#4A0D1B]">Return to storefront</a>
  </form></div>;
  if (!allowed) return <div className="min-h-screen bg-[#FDF3DC] grid place-items-center p-6"><div className="max-w-md bg-[#FFFAEF] border border-[#DFCCA6] p-8 text-center"><ShieldCheck className="mx-auto text-[#B5832C] mb-4" size={38}/><h1 className="font-editorial text-2xl text-[#4A0D1B]">Admin access required</h1><p className="text-sm text-[#806B61] my-4">{authError || 'Your account is not assigned an administrator role.'}</p><button onClick={signOut} className="bg-[#4A0D1B] text-[#FDF3DC] px-5 py-3 text-xs uppercase tracking-widest">Sign out</button></div></div>;

  const visibleNav = isManager ? nav.filter(item => !['overview','coupons','settings'].includes(item.id)) : nav;
  const heading = visibleNav.find(n => n.id === section)?.label || 'Products';
  const statCards = [
    ['Gross sales', money(stats.revenue), CreditCard], ['Orders', stats.orders, ShoppingBag],
    ['Products', stats.products, Package], ['Customers', stats.customers, Users],
    ['Orders to fulfil', stats.pending, Activity], ['Customer enquiries', stats.enquiries, Mail],
  ] as const;
  const columns: Record<string, string[]> = {
    products: isManager ? ['name','sku','stock_quantity','status'] : ['name','sku','base_price','stock_quantity','status'], categories: ['name','slug','is_active'],
    collections: ['name','slug','is_featured','is_active'], orders: ['order_number','status','total_amount','payment_status','created_at'],
    customers: ['full_name','email','phone','created_at'], contacts: ['full_name','email','topic','phone','status','created_at'],
    campaigns: ['title','position','is_active','display_order'], reviews: ['products','rating','title','is_approved','created_at'],
    coupons: ['code','discount_type','discount_value','used_count','is_active','expires_at'],
  };
  const labelFor = (key: string, row: any) => {
    if (key === 'products') return row.products?.name || 'Product';
    if (key === 'categories') return row.categories?.name || '—';
    if (key === 'collections') return row.collections?.name || '—';
    const value = row[key];
    if (key === 'base_price' || key === 'total_amount') return money(value);
    if (key.endsWith('_at')) return date(value);
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (value && typeof value === 'object') return JSON.stringify(value).slice(0, 80);
    return value ?? '—';
  };
  const canCreate = ['products','categories','collections','coupons','campaigns'].includes(section) && !(isManager && ['products','coupons'].includes(section));
  const visibleCreateFields = isManager && section === 'products' ? (createLabels.products || []).filter(key => !['base_price','sale_price'].includes(key)) : (createLabels[section] || []);
  return <div className="min-h-screen bg-[#F8F0DF] text-[#241214]">
    {mobileNav && <button aria-label="Close menu" onClick={()=>setMobileNav(false)} className="fixed inset-0 bg-black/40 z-40 lg:hidden"/>}
    <aside className={`fixed z-50 inset-y-0 left-0 flex flex-col bg-[#2F0710] text-[#FDF3DC] border-r border-[#6C3C35] transition-all ${mobileNav?'translate-x-0':'-translate-x-full'} lg:translate-x-0 ${collapsed?'lg:w-[76px]':'lg:w-[260px]'} w-[260px]`}>
      <div className="h-[86px] flex items-center justify-between px-6 border-b border-white/10"><div className={collapsed?'hidden':'block'}><div className="font-editorial text-2xl tracking-wide">Priyontor</div><div className="text-[9px] uppercase tracking-[.28em] text-[#D4A44B] mt-1">Admin Studio</div></div>{collapsed&&<Gem className="mx-auto text-[#D4A44B]"/>}<button className="lg:hidden" onClick={()=>setMobileNav(false)}><X/></button></div>
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">{visibleNav.map(item=><button key={item.id} onClick={()=>{setSection(item.id);setSearch('');setMobileNav(false)}} title={collapsed?item.label:undefined} className={`w-full flex items-center gap-3 px-3 py-3 text-left text-[12px] tracking-wide transition-colors ${section===item.id?'bg-[#B5832C] text-[#2F0710]':'text-[#F2E5CD]/75 hover:bg-white/10 hover:text-white'} ${collapsed?'lg:justify-center':''}`}><item.icon size={17}/><span className={collapsed?'lg:hidden':''}>{item.label}</span>{section===item.id&&!collapsed&&<ChevronRight size={14} className="ml-auto"/>}</button>)}</nav>
      <div className="p-4 border-t border-white/10"><div className={`text-[11px] text-[#F2E5CD]/70 truncate mb-3 ${collapsed?'lg:hidden':''}`}>{session.user.email}</div><div className="flex gap-2"><a href="/" className={`flex-1 text-center border border-[#D4A44B]/50 px-2 py-2 text-[10px] uppercase tracking-wider hover:bg-white/10 ${collapsed?'lg:hidden':''}`}>View store</a><button onClick={signOut} title="Sign out" className="border border-white/20 p-2 hover:bg-white/10"><LogOut size={15}/></button></div></div>
      <button onClick={()=>setCollapsed(v=>!v)} className="hidden lg:flex items-center justify-center gap-2 py-3 border-t border-white/10 text-[10px] uppercase tracking-widest text-[#D4A44B]">{collapsed?<ChevronRight size={15}/>:<><ChevronLeft size={15}/> Collapse</>}</button>
    </aside>
    <div className={`min-h-screen transition-all ${collapsed?'lg:pl-[76px]':'lg:pl-[260px]'}`}>
      <header className="h-[86px] bg-[#FFFAEF] border-b border-[#DFCCA6] flex items-center px-5 lg:px-9 sticky top-0 z-30">
        <button onClick={()=>setMobileNav(true)} className="lg:hidden mr-4 text-[#4A0D1B]"><Menu/></button><div><div className="text-[9px] uppercase tracking-[.25em] text-[#9B783D]">PRIYONTOR / ADMINISTRATION</div><h1 className="font-editorial text-2xl text-[#4A0D1B]">{heading}</h1></div><div className="ml-auto flex items-center gap-3"><span className="hidden sm:block text-[10px] tracking-wider text-[#806B61]">{new Date().toLocaleDateString('en-IN',{weekday:'short',day:'2-digit',month:'short',year:'numeric'})}</span><button onClick={loadSection} className="p-2 border border-[#DFCCA6] text-[#4A0D1B] hover:bg-[#F7E8C6]" title="Refresh"><RefreshCw size={16}/></button></div>
      </header>
      <main className="p-5 lg:p-9 max-w-[1500px] mx-auto">
        {error&&<div className="mb-5 border border-red-200 bg-red-50 text-red-800 px-4 py-3 text-sm flex justify-between">{error}<button onClick={()=>setError('')}><X size={16}/></button></div>}
        {section==='overview' && !isManager?<div className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] uppercase tracking-[.24em] text-[#9B783D] mb-2">STORE PERFORMANCE</p><h2 className="font-editorial text-3xl text-[#4A0D1B]">Good day. Here’s your store at a glance.</h2><p className="text-sm text-[#806B61] mt-2">A live snapshot of your Priyontor storefront.</p></div><button onClick={()=>setSection('products')} className="bg-[#4A0D1B] text-[#FDF3DC] px-5 py-3 text-[10px] uppercase tracking-[.18em] flex items-center gap-2"><Plus size={15}/> Manage catalogue</button></div>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{statCards.map(([label,value,Icon])=><div key={label} className="bg-[#FFFAEF] border border-[#DFCCA6] p-5"><div className="flex justify-between items-center"><span className="text-[10px] uppercase tracking-[.16em] text-[#806B61]">{label}</span><span className="p-2 bg-[#F7E8C6] text-[#8B5D20]"><Icon size={17}/></span></div><div className="font-editorial text-3xl text-[#4A0D1B] mt-4">{value}</div><div className="h-px bg-gradient-to-r from-[#B5832C] to-transparent mt-5"/></div>)}</div>
          <div className="bg-[#FFFAEF] border border-[#DFCCA6]"><div className="p-5 border-b border-[#DFCCA6] flex justify-between"><div><h3 className="font-editorial text-xl text-[#4A0D1B]">Recent orders</h3><p className="text-xs text-[#806B61] mt-1">Latest customer purchases</p></div><button onClick={()=>setSection('orders')} className="text-[10px] uppercase tracking-widest text-[#8B5D20]">View all →</button></div>
          <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="bg-[#F7E8C6]/60 text-[#806B61] uppercase tracking-wider"><tr>{['Order','Status','Total',''].map(x=><th key={x} className="p-4 font-medium">{x}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.id} className="border-t border-[#EFE2C9]"><td className="p-4 font-medium text-[#4A0D1B]">{r.order_number}</td><td className="p-4">{titleCase(r.status||'')}</td><td className="p-4">{money(r.total_amount)}</td><td className="p-4 text-right">{date(r.created_at)}</td></tr>)}{!rows.length&&<tr><td colSpan={4} className="p-8 text-center text-[#806B61]">No orders have been placed yet.</td></tr>}</tbody></table></div></div>
        </div>:section==='settings' && !isManager?<SettingsPanel notify={notify}/>:<div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] uppercase tracking-[.22em] text-[#9B783D] mb-2">STORE MANAGEMENT</p><h2 className="font-editorial text-3xl text-[#4A0D1B]">{heading}</h2><p className="text-sm text-[#806B61] mt-1">Manage your {heading.toLowerCase()} in one place.</p></div><div className="flex gap-2">{canCreate&&<button onClick={()=>{setForm({});setProductImages([]);setImagePreviews([]);setExistingProductImages([]);setShowForm(true)}} className="bg-[#4A0D1B] text-[#FDF3DC] px-4 py-3 text-[10px] uppercase tracking-widest flex items-center gap-2"><Plus size={15}/> Add {section==='campaigns'?'campaign':section.slice(0,-1)}</button>}</div></div>
          <div className="bg-[#FFFAEF] border border-[#DFCCA6] flex items-center px-4 gap-3"><Search size={16} className="text-[#9B783D]"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={`Search ${heading.toLowerCase()}…`} className="w-full py-3 bg-transparent outline-none text-sm placeholder:text-[#A99883]"/></div>
          {showForm&&<div className="fixed inset-0 z-[80] bg-black/55 flex items-center justify-center p-3 sm:p-6"><div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto bg-[#FFFAEF] border border-[#B5832C] p-5 sm:p-7 shadow-2xl"><div className="flex justify-between mb-4"><h3 className="font-editorial text-xl text-[#4A0D1B]">{editingRow ? 'Edit' : 'Create'} {section==='campaigns'?'campaign':section.slice(0,-1)}</h3><button type="button" onClick={()=>{setShowForm(false);setEditingRow(null);setExistingProductImages([]);}}><X size={18}/></button></div><form onSubmit={createRow} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{visibleCreateFields.map(key=><label key={key} className="text-[10px] uppercase tracking-wider text-[#806B61]">{titleCase(key)}<input required={['name','slug','base_price','code','title','image_url','discount_type','discount_value'].includes(key)} type={['base_price','sale_price','stock_quantity','display_order','discount_value','min_order_amount','usage_limit'].includes(key)?'number':key==='expires_at'?'datetime-local':'text'} step="any" value={form[key]??''} onChange={e=>setForm((p:any)=>({...p,[key]:e.target.value}))} className="block w-full mt-2 border border-[#DFCCA6] bg-white px-3 py-2.5 text-sm normal-case tracking-normal"/></label>)}{section==='products'&&<div className="sm:col-span-2 lg:col-span-3 border border-dashed border-[#B5832C] bg-[#FDF3DC]/50 p-4"><label className="flex cursor-pointer flex-col items-center justify-center gap-2 text-center py-4"><Image size={28} className="text-[#8B5D20]"/><span className="text-xs font-semibold uppercase tracking-widest text-[#4A0D1B]">Upload product images</span><span className="text-xs normal-case tracking-normal text-[#806B61]">Select multiple JPG, PNG or WEBP images. First image becomes the primary image.</span><input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" multiple className="mt-2 block max-w-full text-xs" onChange={e=>{handleProductImageSelection(e.target.files);e.currentTarget.value='';}}/></label>{loadingProductImages&&<p className="mt-3 text-xs text-[#806B61]">Loading saved product images…</p>}{(existingProductImages.length>0||imagePreviews.length>0)&&<div className="mt-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">{existingProductImages.map((image:any)=><div key={`saved-${image.id}`} className="border border-[#DFCCA6] bg-white p-1"><img src={image.image_url} alt={image.alt_text||'Saved product image'} className="w-full aspect-square object-cover" loading="lazy"/><span className="block px-1 py-2 text-[9px] uppercase tracking-wider text-[#806B61]">{image.is_primary?'Saved primary image':'Saved gallery image'}</span></div>)}{imagePreviews.map((src,i)=><div key={src} className="relative border border-[#DFCCA6] bg-white p-1"><img src={src} alt={`New product preview ${i+1}`} className="w-full aspect-square object-cover"/><span className="block px-1 py-2 text-[9px] uppercase tracking-wider text-[#806B61]">{i===0&&existingProductImages.length===0?'New primary image':`New gallery image ${i+1}`}</span><button type="button" onClick={()=>{URL.revokeObjectURL(src);setProductImages(old=>old.filter((_,j)=>j!==i));setImagePreviews(old=>old.filter((_,j)=>j!==i));}} className="absolute right-2 top-2 bg-white/90 p-1 text-red-700" aria-label="Remove image"><X size={14}/></button></div>)}</div>}</div>}<div className="sm:col-span-2 lg:col-span-3 flex justify-end"><button disabled={saving} className="bg-[#4A0D1B] text-[#FDF3DC] px-6 py-3 text-[10px] uppercase tracking-widest">{saving?'Saving…':editingRow?'Save changes':'Save'}</button></div></form></div></div>}
          <div className="bg-[#FFFAEF] border border-[#DFCCA6] overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-left text-xs min-w-[680px]"><thead className="bg-[#F7E8C6]/70 text-[#806B61] uppercase tracking-wider"><tr>{(columns[section]||[]).map(k=><th key={k} className="p-4 font-medium">{titleCase(k==='products'?'Product':k)}</th>)}<th className="p-4 text-right font-medium">Actions</th></tr></thead><tbody>{loading?<tr><td colSpan={8} className="p-10 text-center text-[#806B61]">Loading records…</td></tr>:filtered.map(row=><tr key={row.id} className="border-t border-[#EFE2C9] hover:bg-[#FDF3DC]/60">{(columns[section]||[]).map(k=><td key={k} className="p-4 max-w-[240px] truncate">{k==='status'&&section==='orders'?<select value={row.status} onChange={e=>updateRow('orders',row.id,{status:e.target.value})} className="border border-[#DFCCA6] bg-white px-2 py-1">{(isManager ? [...new Set([row.status, 'confirmed','processing','shipped','delivered'])] : ['pending','confirmed','processing','shipped','delivered','cancelled','refunded']).map(s=><option key={s}>{s}</option>)}</select>:k==='is_approved'?<button onClick={()=>updateRow('reviews',row.id,{is_approved:!row.is_approved})} className={`px-2 py-1 ${row.is_approved?'bg-green-100 text-green-800':'bg-amber-100 text-amber-800'}`}>{row.is_approved?'Approved':'Pending'}</button>:k==='is_active'?<button onClick={()=>updateRow(tableFor[section as keyof typeof tableFor],row.id,{is_active:!row.is_active})} className={`px-2 py-1 ${row.is_active?'bg-green-100 text-green-800':'bg-stone-100 text-stone-600'}`}>{row.is_active?'Active':'Inactive'}</button>:labelFor(k,row)}</td>)}<td className="p-4 text-right"><div className="inline-flex gap-2">{section==='campaigns'&&<button onClick={()=>updateRow('banners',row.id,{is_active:!row.is_active})} className="p-2 border border-[#DFCCA6]"><Activity size={14}/></button>}{section==='contacts'&&<button onClick={()=>updateRow('contact_inquiries',row.id,{status:row.status==='resolved'?'new':'resolved'})} title="Toggle enquiry status" className="p-2 border border-[#DFCCA6] text-[#8B5D20]"><Check size={14}/></button>}{['products','categories','collections','coupons','campaigns'].includes(section)&&<button title="Edit" onClick={()=>section==='products'?openEditProduct(row):(setEditingRow(row),setForm({...row}),setProductImages([]),setImagePreviews([]),setExistingProductImages([]),setShowForm(true))} className="p-2 border border-[#DFCCA6] text-[#8B5D20]"><Pencil size={14}/></button>}{['products','categories','collections','coupons','campaigns','reviews','contacts'].includes(section)&&<button onClick={()=>setDeleteTarget({table:tableFor[section as keyof typeof tableFor],id:row.id,label:row.name||row.title||row.code||'this item'})} title="Delete" className="p-2 border border-[#E7C9C5] text-red-700"><X size={14}/></button>}</div></td></tr>)}{!loading&&!filtered.length&&<tr><td colSpan={8} className="p-10 text-center text-[#806B61]">No matching records found.</td></tr>}</tbody></table></div></div>
        </div>}
      </main>
    </div>
    {deleteTarget&&<div className="fixed inset-0 z-[90] bg-black/55 flex items-center justify-center p-4"><div className="w-full max-w-md bg-[#FFFAEF] border border-[#B5832C] p-6 shadow-2xl"><h3 className="font-editorial text-xl text-[#4A0D1B]">Delete item?</h3><p className="text-sm text-[#806B61] mt-2">Are you sure you want to delete <strong>{deleteTarget.label}</strong>? This action cannot be undone.</p><div className="flex justify-end gap-2 mt-6"><button onClick={()=>setDeleteTarget(null)} className="px-4 py-2.5 border border-[#DFCCA6] text-xs uppercase">Cancel</button><button onClick={()=>removeRow(deleteTarget.table,deleteTarget.id)} className="px-4 py-2.5 bg-red-700 text-white text-xs uppercase">Delete</button></div></div></div>}
    {notice&&<div className="fixed bottom-5 right-5 z-[70] bg-[#2F0710] text-[#FDF3DC] border border-[#B5832C] px-5 py-3 text-xs shadow-xl">{notice}</div>}
  </div>;
}

function SettingsPanel({ notify }: { notify: (s:string)=>void }) {
  const [tax, setTax] = useState<any[]>([]);
  const [shipping, setShipping] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(()=>{ Promise.all([supabase.from('tax_settings').select('*').order('created_at'),supabase.from('shipping_settings').select('*').order('created_at')]).then(([a,b])=>{setTax(a.data||[]);setShipping(b.data||[]);}); },[]);
  const save = async (table:string, rows:any[], setRows:(r:any[])=>void) => {
    setBusy(true);
    for (const row of rows) {
      const {id, ...payload}=row;
      const {error}=await supabase.from(table).update(payload).eq('id',id);
      if(error){notify(error.message);setBusy(false);return;}
    }
    setBusy(false);notify('Store settings saved');
  };
  const panel = (title:string, table:string, rows:any[], setRows:(r:any[])=>void) => <section className="bg-[#FFFAEF] border border-[#DFCCA6] p-5"><h3 className="font-editorial text-xl text-[#4A0D1B] mb-4">{title}</h3>{rows.length?rows.map((r,i)=><div key={r.id} className="grid sm:grid-cols-3 gap-3 border-t border-[#EFE2C9] py-3">{Object.keys(r).filter(k=>!['id','created_at','updated_at'].includes(k)).slice(0,5).map(k=><label key={k} className="text-[10px] uppercase tracking-wider text-[#806B61]">{titleCase(k)}<input value={typeof r[k]==='boolean'?String(r[k]):r[k]??''} onChange={e=>setRows(rows.map((x,j)=>j===i?{...x,[k]:typeof r[k]==='boolean'?e.target.value==='true':e.target.value}:x))} className="block w-full mt-1 border border-[#DFCCA6] bg-white px-2 py-2 text-xs"/></label>)}</div>):<p className="text-sm text-[#806B61]">No settings records found. Add a record through your Supabase dashboard.</p>}<button disabled={busy||!rows.length} onClick={()=>save(table,rows,setRows)} className="mt-4 bg-[#4A0D1B] text-[#FDF3DC] px-5 py-2.5 text-[10px] uppercase tracking-widest">{busy?'Saving…':'Save changes'}</button></section>;
  return <div className="space-y-5"><div><p className="text-[10px] uppercase tracking-[.22em] text-[#9B783D] mb-2">CONFIGURATION</p><h2 className="font-editorial text-3xl text-[#4A0D1B]">Store settings</h2><p className="text-sm text-[#806B61] mt-1">Manage tax and shipping configuration.</p></div>{panel('Tax configuration','tax_settings',tax,setTax)}{panel('Shipping configuration','shipping_settings',shipping,setShipping)}</div>;
}
