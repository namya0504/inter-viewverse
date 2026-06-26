
CREATE OR REPLACE FUNCTION public.match_chunks(query_embedding vector(1536), match_count INT DEFAULT 6, p_user UUID DEFAULT NULL)
RETURNS TABLE(id UUID, resource_id UUID, chunk_index INT, content TEXT, metadata JSONB, similarity FLOAT)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT c.id, c.resource_id, c.chunk_index, c.content, c.metadata, 1 - (c.embedding <=> query_embedding) AS similarity
  FROM public.resource_chunks c
  WHERE (p_user IS NULL OR c.user_id = p_user) AND c.embedding IS NOT NULL
  ORDER BY c.embedding <=> query_embedding
  LIMIT match_count;
$$;
