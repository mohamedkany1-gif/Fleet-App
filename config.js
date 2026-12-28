/* ============================================================
   المكان الوحيد للمفاتيح في التطبيق.
   المفتاح هنا publishable (نفس نوع مفتاح مخزني) وصلاحيته محددة بالـRLS،
   مش بالمفتاح نفسه. ممنوع هنا: service_role / secret key / أي باسورد.
   ============================================================ */
window.FLEET_CONFIG = {
  SUPABASE_URL: 'https://uikbmcrxnsykdipxlpte.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_VufMRskf8E1GYZRf4_7P4Q_g_CjVJ8v'
};
