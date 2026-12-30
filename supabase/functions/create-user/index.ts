import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { email, password, role } = await req.json();

    if (!email || !password || !role) {
      throw new Error("Faltan campos obligatorios: email, password, role");
    }

    if (password.length < 6) {
      throw new Error("La contraseña debe tener al menos 6 caracteres");
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    // Verificar límite de usuarios
    const { count, error: countError } = await supabaseAdmin
      .from("users")
      .select("id", { count: "exact", head: true });

    if (countError) throw countError;

    if (count !== null && count >= 5) {
      throw new Error("Límite de 5 usuarios alcanzado. Contacta al desarrollador.");
    }

    // Verificar que el email no exista ya
    const { data: existing } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existing) {
      throw new Error("Ya existe un usuario con ese email");
    }

    // Crear usuario en Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { role },
    });

    if (authError) throw authError;

    // Insertar en tabla users
    const { data: userRow, error: insertError } = await supabaseAdmin
      .from("users")
      .insert({
        id: authData.user.id,
        email,
        role,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    return new Response(
      JSON.stringify({ user: userRow }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("❌ Error en create-user:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Error desconocido" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});