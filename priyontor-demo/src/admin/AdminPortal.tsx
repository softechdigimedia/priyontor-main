import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,  BadgePercent, Boxes, Check,  ChevronLeft, ChevronRight,
   CreditCard, FolderTree, Gem, LayoutDashboard, LogOut, Mail, Menu, Package, Pencil,
  Plus, Search, Settings, ShieldCheck, ShoppingBag, Star, Users, X, Image, RefreshCw,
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
  const [primaryNewImageIndex, setPrimaryNewImageIndex] = useState<number | null>(null);
  const [imageActionBusy, setImageActionBusy] = useState<string | null>(null);
  const [existingProductImages, setExistingProductImages] = useState<Array<{ id?: string; image_url: string; alt_text?: string | null; is_primary?: boolean | null }>>([]);
  const [productCategories, setProductCategories] = useState<any[]>([]);
  const [productCollections, setProductCollections] = useState<any[]>([]);
  const [categoryCollectionMap, setCategoryCollectionMap] = useState<Record<string, string[]>>({});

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
    if (!['products','categories'].includes(section)) return;
    let cancelled = false;
    const loadProductTaxonomy = async () => {
      const [categoriesResult, collectionsResult, linksResult] = await Promise.all([
        supabase.from('categories').select('id,name').order('name'),
        supabase.from('collections').select('id,name').order('name'),
        supabase.from('category_collections').select('category_id,collection_id'),
      ]);
      if (cancelled) return;
      if (!categoriesResult.error) setProductCategories(categoriesResult.data || []);
      if (!collectionsResult.error) setProductCollections(collectionsResult.data || []);
      if (!linksResult.error) {
        const map: Record<string, string[]> = {};
        (linksResult.data || []).forEach((link: any) => { (map[link.category_id] ||= []).push(link.collection_id); });
        setCategoryCollectionMap(map);
      } else if (linksResult.error.code !== '42P01') {
        setError(`Could not load category-collection links: ${linksResult.error.message}`);
      }
    };
    void loadProductTaxonomy();
    return () => { cancelled = true; };
  }, [section]);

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
    if (userRole === 'manager' && section === 'overview') { setSection('products'); return; }
    if (section === 'overview') { await loadOverview(); return; }
    if (section === 'settings') { setRows([]); return; }
    setLoading(true); setError('');
    let query: any = supabase.from(tableFor[section as keyof typeof tableFor]).select('*').order('created_at', { ascending: false }).limit(150);
    if (section === 'products') query = query.select('id,name,slug,description,short_description,sku,base_price,sale_price,category_id,collection_id,material,weight,weight_unit,purity,stone_type,stone_weight,dimensions,stock_quantity,low_stock_threshold,status,is_featured,is_bestseller,is_new_arrival,meta_title,meta_description,tags,metadata,created_at,updated_at,categories(name),collections(name)').order('created_at', { ascending: false }).limit(150);
    if (section === 'orders') {
      query = query.select('*').order('created_at', { ascending: false }).limit(150);
    }
    if (section === 'reviews') query = query.select('*, products(name)').order('created_at', { ascending: false }).limit(150);
    const { data, error: queryError } = await query;
    if (queryError) setError(queryError.message);
    setRows(data || []); setLoading(false);
  }, [section, loadOverview, userRole]);
  useEffect(() => { if (allowed) loadSection(); }, [allowed, loadSection]);
  useEffect(() => { if (isManager && section === 'overview') setSection('products'); }, [isManager, section]);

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
  const saveCategoryCollections = async (categoryId: string, collectionIds: string[]) => {
    const { error: deleteError } = await supabase.from('category_collections').delete().eq('category_id', categoryId);
    if (deleteError) return deleteError;
    if (!collectionIds.length) return null;
    const { error: insertError } = await supabase.from('category_collections').insert(
      [...new Set(collectionIds)].map(collection_id => ({ category_id: categoryId, collection_id }))
    );
    return insertError;
  };

  const openEditCategory = async (row: any) => {
    setEditingRow(row);
    setForm({ ...row, collection_ids: categoryCollectionMap[row.id] || [] });
    setShowForm(true);
    const { data, error: linkError } = await supabase.from('category_collections').select('collection_id').eq('category_id', row.id);
    if (linkError) {
      setError(`Could not load category collections: ${linkError.message}`);
      return;
    }
    const ids = (data || []).map((item: any) => item.collection_id);
    setForm((current: any) => ({ ...current, collection_ids: ids }));
  };

  const createRow = async (ev: React.FormEvent) => {
    ev.preventDefault(); setSaving(true);
    const table = tableFor[section as keyof typeof tableFor];
    const payload = { ...form };
    const selectedCategoryCollectionIds: string[] = Array.isArray(payload.collection_ids) ? payload.collection_ids : [];
    if (section === 'categories') { delete payload.collection_ids; ['id','created_at','updated_at'].forEach(key => delete payload[key]); }
    if (section === 'products') {
      const selectedStateTag = String(payload.stateTag || '').trim();
      const validStatesAndTerritories = [
        'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
        'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
        'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan',
        'Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal',
        'Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli and Daman and Diu',
        'Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry',
      ];
      if (selectedStateTag && !validStatesAndTerritories.includes(selectedStateTag)) {
        setSaving(false); setError('Please select a valid state tag for this product.'); return;
      }
      const availableSizes = String(payload.availableSizesInput || '')
        .split(/[\n,]/).map((value: string) => value.trim()).filter(Boolean);
      const colorEntries = String(payload.colorwaysInput || '')
        .split(/[\n,]/).map((value: string) => value.trim()).filter(Boolean);
      const colorways = colorEntries.map((entry: string) => {
        const separator = entry.lastIndexOf(':');
        const name = (separator >= 0 ? entry.slice(0, separator) : entry).trim();
        const hex = (separator >= 0 ? entry.slice(separator + 1) : '').trim();
        return { name, hex };
      });
      if (!availableSizes.length) {
        setSaving(false); setError('Add at least one available size.'); return;
      }
      if (!colorways.length || colorways.some((color: {name:string;hex:string}) => !color.name || !/^#[0-9A-Fa-f]{6}$/.test(color.hex))) {
        setSaving(false); setError('Add at least one color using the format Name:#HEX, for example Maroon:#800000.'); return;
      }
      const productMetadata: Record<string, any> = {
        ...(payload.metadata && typeof payload.metadata === 'object' ? payload.metadata : {}),
        availableSizes,
        colorways,
      };
      if (selectedStateTag) {
        productMetadata.state = selectedStateTag;
        productMetadata.stateLabel = selectedStateTag;
      } else {
        delete productMetadata.state;
        delete productMetadata.stateLabel;
      }
      payload.metadata = productMetadata;
      delete payload.stateTag;
      delete payload.availableSizesInput;
      delete payload.colorwaysInput;
      ['id','created_at','updated_at','categories','collections','purity','weight','weight_unit'].forEach(key => delete payload[key]);
      ['category_id','collection_id'].forEach(key => { if (payload[key] === '') payload[key] = null; });
      ['is_featured','is_bestseller','is_new_arrival'].forEach(key => { payload[key] = payload[key] === true || payload[key] === 'true'; });
      if (!payload.status) payload.status = 'active';
    }
    ['base_price','sale_price','stock_quantity','display_order','discount_value','min_order_amount','usage_limit'].forEach(k => {
      if (payload[k] === '' || payload[k] === undefined) delete payload[k];
      else if (payload[k] !== undefined) payload[k] = Number(payload[k]);
    });
    if (section === 'campaigns' || section === 'categories' || section === 'collections') payload.is_active = true;
    if (section === 'coupons') payload.is_active = true;
    if (section === 'categories') {
      if (!selectedCategoryCollectionIds.length) { setSaving(false); setError('Select at least one collection for this category.'); return; }
      let categoryId = editingRow?.id;
      if (editingRow) {
        const { error: updateError } = await supabase.from('categories').update(payload).eq('id', editingRow.id);
        if (updateError) { setSaving(false); setError(updateError.message); return; }
      } else {
        const { data: createdCategory, error: insertError } = await supabase.from('categories').insert(payload).select('id').single();
        if (insertError || !createdCategory) { setSaving(false); setError(insertError?.message || 'Could not create category'); return; }
        categoryId = createdCategory.id;
      }
    const linkError = await saveCategoryCollections(
  categoryId,
  selectedCategoryCollectionIds
);

if (linkError) {
  setSaving(false);
  setError(`Category saved, but collection assignments failed: ${linkError.message}`);
  return;
}

// Immediately update the category-collection mapping.
setCategoryCollectionMap(current => ({
  ...current,
  [categoryId]: [...new Set(selectedCategoryCollectionIds)],
}));
    } else if (section === 'products') {
      let productId = editingRow?.id;
      if (editingRow) {
        const { error: updateError } = await supabase.from('products').update(payload).eq('id', editingRow.id);
        if (updateError) { setSaving(false); setError(updateError.message); return; }
      } else {
        const { data: createdProduct, error: insertError } = await supabase.from('products').insert(payload).select('id').single();
        if (insertError || !createdProduct) { setSaving(false); setError(insertError?.message || 'Could not create product'); return; }
        productId = createdProduct.id;
      }
      if (productImages.length) {
        const imageRows: any[] = [];
        for (let index = 0; index < productImages.length; index++) {
          const file = productImages[index];
          const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
          const path = `products/${productId}/${crypto.randomUUID()}.${extension}`;
          const { error: uploadError } = await supabase.storage.from('product-images').upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type });
          if (uploadError) { setSaving(false); setError(`Product created, but image upload failed: ${uploadError.message}. Check that the public 'product-images' bucket exists.`); return; }
          const { data: publicData } = supabase.storage.from('product-images').getPublicUrl(path);
          imageRows.push({ product_id: productId, image_url: publicData.publicUrl, alt_text: `${payload.name} image ${index + 1}`, is_primary: primaryNewImageIndex === null ? (existingProductImages.length === 0 && index === 0) : index === primaryNewImageIndex, display_order: existingProductImages.length + index });
        }
        const { data: insertedImages, error: imageError } = await supabase.from('product_images').insert(imageRows).select('id,alt_text');
        if (imageError) { setSaving(false); setError(`Product created, but image records could not be saved: ${imageError.message}`); return; }
        const selectedPrimaryIndex = primaryNewImageIndex === null
          ? (existingProductImages.length === 0 ? 0 : null)
          : primaryNewImageIndex;
        const selectedPrimaryAlt = selectedPrimaryIndex === null ? null : `${payload.name} image ${selectedPrimaryIndex + 1}`;
        const selectedPrimaryRow = selectedPrimaryAlt
          ? insertedImages?.find((image: any) => image.alt_text === selectedPrimaryAlt)
          : null;
        if (selectedPrimaryRow?.id) {
          const { error: clearPrimaryError } = await supabase
            .from('product_images')
            .update({ is_primary: false })
            .eq('product_id', productId)
            .neq('id', selectedPrimaryRow.id);
          if (clearPrimaryError) { setSaving(false); setError(`Images uploaded, but other primary flags could not be cleared: ${clearPrimaryError.message}`); return; }
        }
      }
      setProductImages([]); setImagePreviews([]);
    } else if (editingRow) {
      const { error: updateError } = await supabase.from(table).update(payload).eq('id', editingRow.id);
      if (updateError) { setSaving(false); setError(updateError.message); return; }
    } else {
      const { error: insertError } = await supabase.from(table).insert(payload);
      if (insertError) { setSaving(false); setError(insertError.message); return; }
    }
    setSaving(false);
    setShowForm(false); setForm({}); const wasEditing = !!editingRow; await audit(wasEditing ? 'update' : 'create', section, editingRow?.id, payload); setEditingRow(null); setProductImages([]); setImagePreviews([]); setPrimaryNewImageIndex(null); setExistingProductImages([]); notify(`${titleCase(section)} ${wasEditing ? 'updated' : 'created'}`); loadSection();
  };
  const updateRow = async (table: string, id: string, patch: any) => {
    const { error: updateError } = await supabase.from(table).update(patch).eq('id', id);
    if (updateError) setError(updateError.message); else { await audit('update', table, id, patch); notify('Changes saved'); loadSection(); }
  };
  const removeRow = async (table: string, id: string) => {
    const { error: deleteError } = await supabase.from(table).delete().eq('id', id);
    if (deleteError) setError(deleteError.message); else { await audit('delete', table, id); notify('Item deleted'); loadSection(); }
    setDeleteTarget(null);
  };
  const getProductImageStoragePath = (imageUrl: string) => {
    try {
      const pathname = new URL(imageUrl).pathname;
      const marker = '/product-images/';
      const markerIndex = pathname.indexOf(marker);
      return markerIndex >= 0 ? decodeURIComponent(pathname.slice(markerIndex + marker.length)) : null;
    } catch {
      return null;
    }
  };

  const setProductPrimaryImage = async (image: { id?: string; image_url: string; is_primary?: boolean | null }) => {
    if (!image.id || !editingRow?.id) return;
    setImageActionBusy(image.id); setError('');
    const { error: clearError } = await supabase.from('product_images').update({ is_primary: false }).eq('product_id', editingRow.id);
    if (clearError) { setError(`Could not update the primary image: ${clearError.message}`); setImageActionBusy(null); return; }
    const { error: primaryError } = await supabase.from('product_images').update({ is_primary: true }).eq('id', image.id).eq('product_id', editingRow.id);
    if (primaryError) {
      const previousPrimary = existingProductImages.find(item => item.is_primary && item.id);
      if (previousPrimary?.id) {
        await supabase.from('product_images').update({ is_primary: true }).eq('id', previousPrimary.id);
      }
      setError(`Could not set the selected primary image: ${primaryError.message}`);
      setImageActionBusy(null);
      return;
    }
    setExistingProductImages(current => current.map(item => ({ ...item, is_primary: item.id === image.id })));
    setPrimaryNewImageIndex(null);
    setImageActionBusy(null);
    notify('Primary product image updated');
  };

  const deleteProductImage = async (image: { id?: string; image_url: string; is_primary?: boolean | null }) => {
    if (!image.id || !editingRow?.id) return;
    const confirmed = window.confirm('Delete this product image permanently?');
    if (!confirmed) return;
    setImageActionBusy(image.id); setError('');
    const storagePath = getProductImageStoragePath(image.image_url);
    if (storagePath) {
      const { error: storageError } = await supabase.storage.from('product-images').remove([storagePath]);
      if (storageError) {
        setError(`Could not delete the image file: ${storageError.message}`);
        setImageActionBusy(null);
        return;
      }
    }
    const { error: recordError } = await supabase.from('product_images').delete().eq('id', image.id).eq('product_id', editingRow.id);
    if (recordError) {
      setError(`The storage file was removed, but its product image record could not be deleted: ${recordError.message}`);
      setImageActionBusy(null);
      return;
    }
    const remaining = existingProductImages.filter(item => item.id !== image.id);
    setExistingProductImages(remaining);
    if (image.is_primary && remaining.length) {
      await setProductPrimaryImage(remaining[0]);
    } else {
      setImageActionBusy(null);
      notify('Product image deleted');
    }
  };

  const openEditProduct = async (row: any) => {
    setEditingRow(row);
    setForm({
      ...row,
      stateTag: row.metadata?.stateTag || row.metadata?.stateLabel || row.metadata?.state || '',
      availableSizesInput: Array.isArray(row.metadata?.availableSizes) ? row.metadata.availableSizes.join(', ') : '',
      colorwaysInput: Array.isArray(row.metadata?.colorways)
        ? row.metadata.colorways.map((color: any) => `${color.name}:${color.hex}`).join('\\n')
        : '',
      is_featured: !!row.is_featured,
      is_bestseller: !!row.is_bestseller,
      is_new_arrival: !!row.is_new_arrival,
    });
    setProductImages([]);
    setImagePreviews([]);
    setPrimaryNewImageIndex(null);
    setExistingProductImages([]);
    setShowForm(true);

    const { data, error: imageError } = await supabase
      .from('product_images')
      .select('id,image_url,alt_text,is_primary,display_order')
      .eq('product_id', row.id)
      .order('is_primary', { ascending: false })
      .order('display_order', { ascending: true });

    if (imageError) {
      setError(`Product details loaded, but existing images could not be loaded: ${imageError.message}`);
      return;
    }
    setExistingProductImages((data || []).filter((image: any) => !!image.image_url));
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

  const visibleNav = isManager ? nav.filter(item => item.id !== 'overview') : nav;
  const heading = visibleNav.find(n => n.id === section)?.label || 'Products';
  const statCards = [
    ['Gross sales', money(stats.revenue), CreditCard], ['Orders', stats.orders, ShoppingBag],
    ['Products', stats.products, Package], ['Customers', stats.customers, Users],
    ['Orders to fulfil', stats.pending, Activity], ['Customer enquiries', stats.enquiries, Mail],
  ] as const;
  const columns: Record<string, string[]> = {
    products: ['name','sku','base_price','stock_quantity','status'], categories: ['name','slug','collections','is_active'],
    collections: ['name','slug','is_featured','is_active'], orders: ['order_number','status','total_amount','payment_status','created_at'],
    customers: ['full_name','email','phone','created_at'], contacts: ['full_name','email','topic','phone','status','created_at'],
    campaigns: ['title','position','is_active','display_order'], reviews: ['products','rating','title','is_approved','created_at'],
    coupons: ['code','discount_type','discount_value','used_count','is_active','expires_at'],
  };
  const labelFor = (key: string, row: any) => {
    if (key === 'products') return row.products?.name || 'Product';
    if (key === 'categories') return row.categories?.name || '—';
    if (key === 'collections' && section === 'categories') return (categoryCollectionMap[row.id] || []).map(id => productCollections.find(item => item.id === id)?.name).filter(Boolean).join(', ') || '—';
    if (key === 'collections') return row.collections?.name || '—';
    const value = row[key];
    if (key === 'base_price' || key === 'total_amount') return money(value);
    if (key.endsWith('_at')) return date(value);
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (value && typeof value === 'object') return JSON.stringify(value).slice(0, 80);
    return value ?? '—';
  };
  const canCreate = ['products','categories','collections','coupons','campaigns'].includes(section);
  const visibleCreateFields = section === 'products' ? (createLabels.products || []).filter(key => !['purity','weight','weight_unit'].includes(key)) : (createLabels[section] || []);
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
        </div>:section==='settings'?<SettingsPanel notify={notify}/>:<div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] uppercase tracking-[.22em] text-[#9B783D] mb-2">STORE MANAGEMENT</p><h2 className="font-editorial text-3xl text-[#4A0D1B]">{heading}</h2><p className="text-sm text-[#806B61] mt-1">Manage your {heading.toLowerCase()} in one place.</p></div><div className="flex gap-2">{canCreate&&<button onClick={()=>{setForm(section==='products'?{status:'active',is_featured:false,is_bestseller:false,is_new_arrival:false,stateTag:'',availableSizesInput:'',colorwaysInput:''}:section==='categories'?{collection_ids:[]}: {});setProductImages([]);setImagePreviews([]);setPrimaryNewImageIndex(null);setExistingProductImages([]);setShowForm(true)}} className="bg-[#4A0D1B] text-[#FDF3DC] px-4 py-3 text-[10px] uppercase tracking-widest flex items-center gap-2"><Plus size={15}/> Add {section==='campaigns'?'campaign':section.slice(0,-1)}</button>}</div></div>
          <div className="bg-[#FFFAEF] border border-[#DFCCA6] flex items-center px-4 gap-3"><Search size={16} className="text-[#9B783D]"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={`Search ${heading.toLowerCase()}…`} className="w-full py-3 bg-transparent outline-none text-sm placeholder:text-[#A99883]"/></div>
          {showForm&&<div className="fixed inset-0 z-[80] bg-black/55 flex items-center justify-center p-3 sm:p-6"><div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto bg-[#FFFAEF] border border-[#B5832C] p-5 sm:p-7 shadow-2xl"><div className="flex justify-between mb-4"><h3 className="font-editorial text-xl text-[#4A0D1B]">{editingRow ? 'Edit' : 'Create'} {section==='campaigns'?'campaign':section.slice(0,-1)}</h3><button type="button" onClick={()=>{setShowForm(false);setEditingRow(null);}}><X size={18}/></button></div><form onSubmit={createRow} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{section==='products'&&<label className="text-[10px] uppercase tracking-wider text-[#806B61]">State Tag <span className="normal-case tracking-normal text-[#9B783D]">(Optional)</span><select value={form.stateTag??''} onChange={e=>setForm((p:any)=>({...p,stateTag:e.target.value}))} className="block w-full mt-2 border border-[#DFCCA6] bg-white px-3 py-2.5 text-sm normal-case tracking-normal"><option value="">Select state / union territory</option>{['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry'].map(state=><option key={state} value={state}>{state}</option>)}</select></label>}{section==='products'&&<><label className="text-[10px] uppercase tracking-wider text-[#806B61]">Available Sizes <span className="text-red-700">*</span><textarea required rows={2} value={form.availableSizesInput??''} onChange={e=>setForm((p:any)=>({...p,availableSizesInput:e.target.value}))} placeholder="Example: Free Size, S, M, L, XL" className="block w-full mt-2 border border-[#DFCCA6] bg-white px-3 py-2.5 text-sm normal-case tracking-normal"/></label><label className="text-[10px] uppercase tracking-wider text-[#806B61]">Available Colors <span className="text-red-700">*</span><textarea required rows={3} value={form.colorwaysInput??''} onChange={e=>setForm((p:any)=>({...p,colorwaysInput:e.target.value}))} placeholder={"One per line: Color Name:#HEX\nExample: Maroon:#800000"} className="block w-full mt-2 border border-[#DFCCA6] bg-white px-3 py-2.5 text-sm normal-case tracking-normal"/><span className="block mt-1 text-[10px] normal-case tracking-normal text-[#9B783D]">Enter each color as Name:#HEX. Example: Red:#B91C1C</span></label></>}{visibleCreateFields.map(key=><label key={key} className="text-[10px] uppercase tracking-wider text-[#806B61]">{key==='category_id'?'Category':key==='collection_id'?'Collection':key==='is_featured'?'Is Featured':key==='is_bestseller'?'Is Bestseller':key==='is_new_arrival'?'Is New Arrival':titleCase(key)}{key==='category_id'||key==='collection_id'?<select value={form[key]??''} onChange={e=>setForm((p:any)=>({...p,[key]:e.target.value||null}))} className="block w-full mt-2 border border-[#DFCCA6] bg-white px-3 py-2.5 text-sm normal-case tracking-normal"><option value="">Select {key==='category_id'?'category':'collection'}</option>{(key==='category_id'?(form.collection_id?productCategories.filter(item=>(categoryCollectionMap[item.id]||[]).includes(form.collection_id)):productCategories):productCollections).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select>:['is_featured','is_bestseller','is_new_arrival'].includes(key)?<select value={String(form[key] ?? false)} onChange={e=>setForm((p:any)=>({...p,[key]:e.target.value==='true'}))} className="block w-full mt-2 border border-[#DFCCA6] bg-white px-3 py-2.5 text-sm normal-case tracking-normal"><option value="true">True</option><option value="false">False</option></select>:key==='status'&&section==='products'?<select value={form.status||'active'} onChange={e=>setForm((p:any)=>({...p,status:e.target.value}))} className="block w-full mt-2 border border-[#DFCCA6] bg-white px-3 py-2.5 text-sm normal-case tracking-normal"><option value="active">Active</option><option value="inactive">Deactivated</option><option value="out_of_stock">Out of stock</option></select>:<input required={['name','slug','base_price','code','title','image_url','discount_type','discount_value'].includes(key)} type={['base_price','sale_price','stock_quantity','display_order','discount_value','min_order_amount','usage_limit'].includes(key)?'number':key==='expires_at'?'datetime-local':'text'} step="any" value={form[key]??''} onChange={e=>setForm((p:any)=>({...p,[key]:e.target.value}))} className="block w-full mt-2 border border-[#DFCCA6] bg-white px-3 py-2.5 text-sm normal-case tracking-normal"/>}</label>)}{section==='categories'&&<div className="sm:col-span-2 lg:col-span-3 border border-[#DFCCA6] bg-white/70 p-4"><div className="text-[10px] uppercase tracking-wider text-[#806B61] mb-3">Collections for this category</div><p className="text-xs text-[#806B61] mb-3">Select one or more collections. Categories can belong to multiple collections.</p>{productCollections.length?<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">{productCollections.map(collection=><label key={collection.id} className="flex items-center gap-2 border border-[#E7D9BE] px-3 py-2 text-xs text-[#4A0D1B]"><input type="checkbox" checked={(form.collection_ids||[]).includes(collection.id)} onChange={e=>setForm((current:any)=>({...current,collection_ids:e.target.checked?[...(current.collection_ids||[]),collection.id]:(current.collection_ids||[]).filter((id:string)=>id!==collection.id)}))}/>{collection.name}</label>)}</div>:<p className="text-xs text-amber-700">No collections found. Create a collection first.</p>}</div>}{section==='products'&&<div className="sm:col-span-2 lg:col-span-3 border border-dashed border-[#B5832C] bg-[#FDF3DC]/50 p-4"><label className="flex cursor-pointer flex-col items-center justify-center gap-2 text-center py-4"><Image size={28} className="text-[#8B5D20]"/><span className="text-xs font-semibold uppercase tracking-widest text-[#4A0D1B]">Upload product images</span><span className="text-xs normal-case tracking-normal text-[#806B61]">Select multiple JPG, PNG or WEBP images. Choose which uploaded image should be primary.</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple className="mt-2 block max-w-full text-xs" onChange={e=>{const files=Array.from(e.target.files||[]).filter(f=>f.type.startsWith('image/'));setProductImages(files);setImagePreviews(files.map(f=>URL.createObjectURL(f)));setPrimaryNewImageIndex(files.length ? (existingProductImages.length ? null : 0) : null);}}/></label>{existingProductImages.length>0&&<div className="mt-4"><p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-[#806B61]">Previously uploaded images</p><div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">{existingProductImages.map((image,i)=><div key={image.id||image.image_url} className="border border-[#DFCCA6] bg-white p-1"><img src={image.image_url} alt={image.alt_text||`Existing product image ${i+1}`} className="w-full aspect-square object-cover"/><span className="block px-1 py-2 text-[9px] uppercase tracking-wider text-[#806B61]">{image.is_primary?'Primary image':`Gallery image ${i+1}`}</span><button type="button" disabled={!image.id||imageActionBusy===image.id||!!image.is_primary} onClick={()=>void setProductPrimaryImage(image)} className="mb-1 w-full px-2 py-1 text-[9px] uppercase tracking-wider border border-[#DFCCA6] text-[#4A0D1B] disabled:opacity-50">{image.is_primary?'Primary selected':'Set as primary'}</button><button type="button" disabled={!image.id||imageActionBusy===image.id} onClick={()=>void deleteProductImage(image)} className="w-full px-2 py-1 text-[9px] uppercase tracking-wider border border-red-200 text-red-700 disabled:opacity-50">{imageActionBusy===image.id?'Please wait…':'Delete image'}</button></div>)}</div></div>}{imagePreviews.length>0&&<div className="mt-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">{imagePreviews.map((src,i)=><div key={src} className="relative border border-[#DFCCA6] bg-white p-1"><img src={src} alt={`Product preview ${i+1}`} className="w-full aspect-square object-cover"/><span className="block px-1 py-2 text-[9px] uppercase tracking-wider text-[#806B61]">{primaryNewImageIndex===i?'Primary image':`Gallery image ${i+1}`}</span><button type="button" onClick={()=>setPrimaryNewImageIndex(i)} className={`mb-2 w-full px-2 py-1 text-[9px] uppercase tracking-wider ${primaryNewImageIndex===i?'bg-[#4A0D1B] text-white':'border border-[#DFCCA6] text-[#4A0D1B]'}`}>{primaryNewImageIndex===i?'Primary selected':'Set as primary'}</button><button type="button" onClick={()=>{setProductImages(old=>old.filter((_,j)=>j!==i));setImagePreviews(old=>old.filter((_,j)=>j!==i));setPrimaryNewImageIndex(current=>current===i?null:current!==null&&current>i?current-1:current);}} className="absolute right-2 top-2 bg-white/90 p-1 text-red-700" aria-label="Remove image"><X size={14}/></button></div>)}</div>}</div>}<div className="sm:col-span-2 lg:col-span-3 flex justify-end"><button disabled={saving} className="bg-[#4A0D1B] text-[#FDF3DC] px-6 py-3 text-[10px] uppercase tracking-widest">{saving?'Saving…':editingRow?'Save changes':'Save'}</button></div></form></div></div>}
          <div className="bg-[#FFFAEF] border border-[#DFCCA6] overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-left text-xs min-w-[680px]"><thead className="bg-[#F7E8C6]/70 text-[#806B61] uppercase tracking-wider"><tr>{(columns[section]||[]).map(k=><th key={k} className="p-4 font-medium">{titleCase(k==='products'?'Product':k)}</th>)}<th className="p-4 text-right font-medium">Actions</th></tr></thead><tbody>{loading?<tr><td colSpan={8} className="p-10 text-center text-[#806B61]">Loading records…</td></tr>:filtered.map(row=><tr key={row.id} className="border-t border-[#EFE2C9] hover:bg-[#FDF3DC]/60">{(columns[section]||[]).map(k=><td key={k} className="p-4 max-w-[240px] truncate">{k==='status'&&section==='orders'?<select value={row.status} onChange={e=>updateRow('orders',row.id,{status:e.target.value})} className="border border-[#DFCCA6] bg-white px-2 py-1">{(isManager ? [...new Set([row.status, 'confirmed','processing','shipped','delivered'])] : ['pending','confirmed','processing','shipped','delivered','cancelled','refunded']).map(s=><option key={s}>{s}</option>)}</select>:k==='status'&&section==='products'?<button onClick={()=>updateRow('products',row.id,{status:row.status==='active'?'inactive':'active'})} className={`px-3 py-1.5 text-[10px] uppercase tracking-wider border ${row.status==='active'?'bg-green-50 text-green-800 border-green-200':'bg-stone-100 text-stone-700 border-stone-300'}`}>{row.status==='active'?'Active':'Deactivated'}</button>:k==='is_approved'?<button onClick={()=>updateRow('reviews',row.id,{is_approved:!row.is_approved})} className={`px-2 py-1 ${row.is_approved?'bg-green-100 text-green-800':'bg-amber-100 text-amber-800'}`}>{row.is_approved?'Approved':'Pending'}</button>:k==='is_active'?<button onClick={()=>updateRow(tableFor[section as keyof typeof tableFor],row.id,{is_active:!row.is_active})} className={`px-2 py-1 ${row.is_active?'bg-green-100 text-green-800':'bg-stone-100 text-stone-600'}`}>{row.is_active?'Active':'Inactive'}</button>:labelFor(k,row)}</td>)}<td className="p-4 text-right"><div className="inline-flex gap-2">{section==='campaigns'&&<button onClick={()=>updateRow('banners',row.id,{is_active:!row.is_active})} className="p-2 border border-[#DFCCA6]"><Activity size={14}/></button>}{section==='contacts'&&<button onClick={()=>updateRow('contact_inquiries',row.id,{status:row.status==='resolved'?'new':'resolved'})} title="Toggle enquiry status" className="p-2 border border-[#DFCCA6] text-[#8B5D20]"><Check size={14}/></button>}{['products','categories','collections','coupons','campaigns'].includes(section)&&<button title="Edit" onClick={()=>{if(section==='categories'){void openEditCategory(row);return;}if(section==='products'){void openEditProduct(row);return;}setEditingRow(row);setForm({...row});setShowForm(true);}} className="p-2 border border-[#DFCCA6] text-[#8B5D20]"><Pencil size={14}/></button>}{['products','categories','collections','coupons','campaigns','reviews','contacts'].includes(section)&&<button onClick={()=>setDeleteTarget({table:tableFor[section as keyof typeof tableFor],id:row.id,label:row.name||row.title||row.code||'this item'})} title="Delete" className="p-2 border border-[#E7C9C5] text-red-700"><X size={14}/></button>}</div></td></tr>)}{!loading&&!filtered.length&&<tr><td colSpan={8} className="p-10 text-center text-[#806B61]">No matching records found.</td></tr>}</tbody></table></div></div>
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
