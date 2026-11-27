-- WEF Canada's own social accounts. A saved setting overrides the default in
-- src/server/settings.ts, so the live rows have to be updated too. Runs once;
-- later edits in Admin -> Settings are kept.
INSERT INTO settings (setting_key, value) VALUES
  ('social_facebook', 'https://www.facebook.com/WEFCanada.org/'),
  ('social_instagram', 'https://www.instagram.com/wef_canada/'),
  ('social_linkedin', 'https://www.linkedin.com/company/wefc-canada/'),
  ('social_youtube', 'https://www.youtube.com/@wef_canada/')
ON DUPLICATE KEY UPDATE value = VALUES(value), updated_by = NULL;
