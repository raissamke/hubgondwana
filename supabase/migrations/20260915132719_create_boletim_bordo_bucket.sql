-- Bucket público para imagens e GIFs do Boletim de Bordo (CommunityFeed)
-- Upload só por usuários autenticados; leitura pública para exibir no feed

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'boletim-bordo',
  'boletim-bordo',
  true,
  8388608,
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO NOTHING;

-- Qualquer pessoa pode ler os arquivos (as URLs são públicas e usadas no feed)
CREATE POLICY "boletim-bordo: public read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'boletim-bordo');

-- Só usuários autenticados podem fazer upload
CREATE POLICY "boletim-bordo: authenticated upload"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'boletim-bordo' AND auth.role() = 'authenticated');
