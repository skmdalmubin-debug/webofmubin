-- allow audio uploads (background music, page-turn sound) up to 20 MB
update storage.buckets set file_size_limit = 20971520,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/svg+xml','application/pdf','audio/mpeg','audio/mp4','audio/ogg','audio/wav','audio/webm','audio/aac','audio/x-m4a']
where id = 'media';
