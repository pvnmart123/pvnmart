-- ============================================================================
-- 0005: Bilingual Telugu Product Labels, Tenglish Search & Srikakulam Store Info
-- ============================================================================

alter table public.products
  add column if not exists telugu_name text not null default '';

alter table public.products
  add column if not exists search_keywords text not null default '';

-- Update default store location to Turakapeta, L.N. Peta Mandal, Srikakulam District, AP 532458
update public.store_settings
set store_address = 'Turakapeta, L.N. Peta Mandal, Srikakulam District, Andhra Pradesh 532458'
where id = 1;

-- Populate Telugu + Tenglish sub-names and search keywords for seeded products
update public.products set telugu_name = 'ఆవు నెయ్యి · Avu Neyyi', search_keywords = 'neyyi, avu neyyi, ghee, bilona, నెయ్యి' where id = '22222222-2222-4222-8222-222222222201';
update public.products set telugu_name = 'టమాటో & అవకాడో · Tomato Box', search_keywords = 'tomato, tamata, avocado, టమాటా' where id = '22222222-2222-4222-8222-222222222202';
update public.products set telugu_name = 'అడవి తేనె · Adavi Tene', search_keywords = 'tene, thene, honey, adavi thene, తేనె' where id = '22222222-2222-4222-8222-222222222203';
update public.products set telugu_name = 'బాస్మతి బియ్యం · Basmati Biyyam', search_keywords = 'biyyam, rice, basmati, అన్నం, బియ్యం' where id = '22222222-2222-4222-8222-222222222204';
update public.products set telugu_name = 'మల్టీగ్రెయిన్ బ్రెడ్ · Multigrain Bread', search_keywords = 'bread, sourdough, బ్రెడ్' where id = '22222222-2222-4222-8222-222222222205';
update public.products set telugu_name = 'కాఫీ పొడి · Filter Coffee Podi', search_keywords = 'coffee, kafi, kapi, coffee podi, కాఫీ' where id = '22222222-2222-4222-8222-222222222206';
update public.products set telugu_name = 'వేరుశనగ నూనె · Palli Nune', search_keywords = 'nune, verusanaga nune, palli oil, groundnut oil, నూనె' where id = '22222222-2222-4222-8222-222222222207';
update public.products set telugu_name = 'పాలకూర & ఆకుకూరలు · Palakura Greens', search_keywords = 'palakura, akukura, spinach, ఆకుకూరలు, పాలకూర' where id = '22222222-2222-4222-8222-222222222208';
update public.products set telugu_name = 'బాదం & జీడిపప్పు · Badam & Jeedipappu', search_keywords = 'badam, jeedipappu, cashew, almond, బాదం, జీడిపప్పు' where id = '22222222-2222-4222-8222-222222222209';
update public.products set telugu_name = 'పసుపు పొడి · Lakadong Pasupu', search_keywords = 'pasupu, turmeric, haldi, పసుపు' where id = '22222222-2222-4222-8222-222222222210';
update public.products set telugu_name = 'బ్రౌన్ గుడ్లు · Kodi Gudlu', search_keywords = 'gudlu, kodi gudlu, eggs, కోడిగుడ్లు, గుడ్లు' where id = '22222222-2222-4222-8222-222222222211';
update public.products set telugu_name = 'గోధుమ పిండి · Godhuma Pindi', search_keywords = 'godhuma pindi, atta, wheat flour, గోధుమ పిండి' where id = '22222222-2222-4222-8222-222222222212';

