-- Seeds the state source directory. Mirrors src/lib/states.ts; rows marked
-- 'manual' are never auto-ingested and exist so the UI can link out honestly.
insert into procurement_sources (state, source_name, source_url, api_endpoint, dataset_id, integration_status, update_frequency, coverage_note) values
 ('TX','Texas DIR / TxSmartBuy','https://www.txsmartbuy.gov/','https://data.texas.gov/resource/w64c-ndf7.json','w64c-ndf7','live','Periodic (vendor sales reporting)','Purchases through DIR cooperative IT contracts; excludes non-DIR agency procurement.'),
 ('NY','NYS Contract Reporter / Open Data NY','https://www.nyscr.ny.gov/','https://data.ny.gov/resource/ehig-g5x3.json','ehig-g5x3','live','Annual','Public authority procurement under PARA; not all executive-agency contracts.'),
 ('WA','WA Dept. of Enterprise Services','https://des.wa.gov/','https://data.wa.gov/resource/n8q6-4twj.json','n8q6-4twj','live','Quarterly','Vendor-reported sales against statewide master contracts.'),
 ('DE','Delaware MMP / Government Support Services','https://mmp.delaware.gov/','https://data.delaware.gov/resource/sifm-293u.json','sifm-293u','live','Monthly','Monthly spend against statewide central contracts.')
on conflict (state, source_name) do update
  set source_url = excluded.source_url,
      api_endpoint = excluded.api_endpoint,
      integration_status = excluded.integration_status,
      update_frequency = excluded.update_frequency,
      coverage_note = excluded.coverage_note;
