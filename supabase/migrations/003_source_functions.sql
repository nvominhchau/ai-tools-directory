CREATE OR REPLACE FUNCTION increment_source_count(source_id uuid, count integer)
RETURNS void AS $$
BEGIN
  UPDATE ingestion_sources
  SET tools_ingested = tools_ingested + count,
      updated_at = now()
  WHERE id = source_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
