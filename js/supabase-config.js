// js/supabase-config.js - SÃO PAULO REGION (sa-east-1)
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

// Configurações do seu NOVO projeto Supabase em São Paulo
const supabaseUrl = 'https://zxyghzzyoisatlcjonoc.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp4eWdoenp5b2lzYXRsY2pvbm9jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc2NzQzMzcsImV4cCI6MjEwMzI1MDMzN30.SCiPs6l847Y_YI-Htcgh9eAAfFhq_b4qwwQkBMmEavU';

export const supabase = createClient(supabaseUrl, supabaseKey);
