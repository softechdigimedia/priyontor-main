// ecosystem.config.mjs
export default {
  apps: [
    {
      name: "rc-sons-backend",
      script: "./server.js",

      instances: "max",
      exec_mode: "cluster",

      autorestart: true,
      watch: false,
      max_memory_restart: "500M",

      kill_timeout: 5000,
      listen_timeout: 3000,

      error_file: "./logs/error.log",
      out_file: "./logs/out.log",
      merge_logs: true,
      log_date_format: "YYYY-MM-DD HH:mm:ss",

      env: {
        NODE_ENV: "development",
        PORT: 4000
      },
      env_production: {
        NODE_ENV: "production",
        PORT: 4000
      }
    }
  ]
};
