CREATE OR REPLACE FUNCTION increment_submission_count(user_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE profiles SET submission_count = submission_count + 1 WHERE id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
