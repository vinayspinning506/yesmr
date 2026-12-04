-- Migration: Add multi-photo gallery support to therapists table
-- Run this in Supabase SQL Editor

-- Add the photos jsonb column with a default empty array
ALTER TABLE therapists
  ADD COLUMN IF NOT EXISTS photos jsonb DEFAULT '[]'::jsonb;

-- Backfill: for every therapist that already has a photo_url,
-- seed the photos array with that single URL so existing data is consistent.
UPDATE therapists
  SET photos = jsonb_build_array(photo_url)
  WHERE photo_url IS NOT NULL
    AND (photos IS NULL OR photos = '[]'::jsonb);
