import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const StoreContext = createContext(null);

const DEFAULT_CONFIG = {
  storeName: 'Mi Local',
  taxId: '',
  address: '',
  phone: '',
  currency: '$',
  taxRate: 16,
  lowStock: 5,
  invoiceFooter: '¡Gracias por su compra!',
};

const MAX_USERS = 5;

const parseJsonField = (value) => {
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return value; }
  }
  return value;
};

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [categories, setCategories] = useState([]);
  const [loaded, setLoaded] = useState(false);

  // Cargar usuario actual
  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };
    getUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => setUser(session?.user)
    );
    return () => subscription.unsubscribe();
  }, []);

  // 🛠️ CORREGIDO: Cargar datos DESPUÉS de tener el perfil
  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        // 1. Primero obtener el perfil (con rol)
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .single();
        
        setCurrentUser(profile);
        const isAdmin = profile?.role === 'admin';

        // 2. Config
        const { data: configData } = await supabase
          .from('config')
          .select('*')
          .eq('user_id', user.id);
        if (configData && configData.length > 0) {
          const configObj = {};
          configData.forEach(c => { configObj[c.key] = JSON.parse(c.value); });
          setConfig({ ...DEFAULT_CONFIG, ...configObj });
        }

        // 3. Categorías: TODOS ven todas
        const { data: categoriesData } = await supabase
          .from('categories')
          .select('*')
          .order('name');
        setCategories(categoriesData || []);

        // 4. Productos: TODOS ven todos
        const { data: productsData } = await supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false });
        setProducts(productsData || []);

        // 5. 🛠️ Ventas: admin ve TODAS, cajero solo las suyas
        // (Las políticas RLS ya permiten esto, pero agregamos el filtro del lado cliente por seguridad)
        let salesQuery = supabase.from('sales').select('*');
        if (!isAdmin) {
          salesQuery = salesQuery.eq('user_id', user.id);
        }
        const { data: salesData } = await salesQuery.order('date', { ascending: false });
        
        const parsedSales = (salesData || []).map(s => ({
          ...s,
          items: parseJsonField(s.items)
        }));
        setSales(parsedSales);

        // 6. Usuarios: solo admin
        if (isAdmin) {
          const { data: usersData } = await supabase
            .from('users')
            .select('*')
            .order('created_at', { ascending: false });
          setUsers(usersData || []);
        }

      } catch (error) {
        console.error('Error cargando datos:', error);
      } finally {
        setLoaded(true);
      }
    };

    loadData();

    // 🛠️ CORREGIDO: Suscripción en tiempo real que se re-configura cuando cambia el rol
    const channelName = `changes_${user.id}`;
    const channel = supabase.channel(channelName);

    channel
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'products' },
        async () => {
          const { data } = await supabase
            .from('products')
            .select('*')
            .order('created_at', { ascending: false });
          setProducts(data || []);
        }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'categories' },
        async () => {
          const { data } = await supabase
            .from('categories')
            .select('*')
            .order('name');
          setCategories(data || []);
        }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'sales' },
        async () => {
          // Re-cargar ventas según el rol actual
          const { data: profile } = await supabase
            .from('users')
            .select('role')
            .eq('id', user.id)
            .single();
          
          const isAdminNow = profile?.role === 'admin';
          
          let query = supabase.from('sales').select('*');
          if (!isAdminNow) {
            query = query.eq('user_id', user.id);
          }
          const { data } = await query.order('date', { ascending: false });
          const parsedSales = (data || []).map(s => ({
            ...s,
            items: parseJsonField(s.items)
          }));
          setSales(parsedSales);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Guardar config
  useEffect(() => {
    if (!loaded || !user) return;
    const saveConfig = async () => {
      await supabase.from('config').upsert(
        Object.entries(config).map(([key, value]) => ({
          user_id: user.id, key, value: JSON.stringify(value)
        }))
      );
    };
    saveConfig();
  }, [config, loaded, user]);

  // ─ Productos (solo admin) ──
  const addProduct = async (p) => {
    if (currentUser?.role !== 'admin') throw new Error('Solo administradores pueden agregar productos');
    const product = { 
      user_id: user.id, name: p.name, category: p.category,
      price: p.price, stock: p.stock, image: p.image || '',
      created_at: new Date().toISOString()
    };
    const { data, error } = await supabase.from('products').insert([product]).select().single();
    if (error) throw error;
    setProducts((prev) => [data, ...prev]);
    return data;
  };

  const updateProduct = async (id, patch) => {
    if (currentUser?.role !== 'admin') throw new Error('Solo administradores pueden editar productos');
    const { data, error } = await supabase
      .from('products').update(patch).eq('id', id).eq('user_id', user.id).select().single();
    if (error) throw error;
    setProducts((prev) => prev.map((p) => (p.id === id ? data : p)));
  };

  const deleteProduct = async (id) => {
    if (currentUser?.role !== 'admin') throw new Error('Solo administradores pueden eliminar productos');
    const { error } = await supabase.from('products').delete().eq('id', id).eq('user_id', user.id);
    if (error) throw error;
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  // ─ Categorías (solo admin) ──
  const addCategory = async (c) => {
    if (currentUser?.role !== 'admin') throw new Error('Solo administradores pueden agregar categorías');
    const category = {
      user_id: user.id, name: c.name, color: c.color,
      description: c.description || '', created_at: new Date().toISOString()
    };
    const { data, error } = await supabase.from('categories').insert([category]).select().single();
    if (error) throw error;
    setCategories((prev) => [data, ...prev]);
    return data;
  };

  const updateCategory = async (id, patch) => {
    if (currentUser?.role !== 'admin') throw new Error('Solo administradores pueden editar categorías');
    const { data, error } = await supabase
      .from('categories').update(patch).eq('id', id).eq('user_id', user.id).select().single();
    if (error) throw error;
    setCategories((prev) => prev.map((c) => (c.id === id ? data : c)));
  };

  const deleteCategory = async (id) => {
    if (currentUser?.role !== 'admin') throw new Error('Solo administradores pueden eliminar categorías');
    const { data: productsUsing } = await supabase
      .from('products').select('id').eq('category', id);
    if (productsUsing && productsUsing.length > 0) {
      return { success: false, count: productsUsing.length };
    }
    const { error } = await supabase.from('categories').delete().eq('id', id).eq('user_id', user.id);
    if (error) throw error;
    setCategories((prev) => prev.filter((c) => c.id !== id));
    return { success: true };
  };

  // ─ Ventas ──
  const registerSale = async ({ items, type, client = '', paymentMethod = 'efectivo' }) => {
    const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0);
    const tax = subtotal * (config.taxRate / 100);
    const total = subtotal + tax;
    const number = `F-${String(sales.length + 1).padStart(4, '0')}`;

    const sale = {
      user_id: user.id, number, date: new Date().toISOString(), type,
      client: type === 'factura' ? client.trim() : '',
      subtotal, tax, total,
      items: JSON.stringify(items), payment_method: paymentMethod
    };

    const { data, error } = await supabase.from('sales').insert([sale]).select().single();
    if (error) throw error;

    for (const item of items) {
      const product = products.find(p => p.id === item.productId);
      if (product) {
        const newStock = Math.max(0, product.stock - item.qty);
        await supabase.from('products').update({ stock: newStock }).eq('id', item.productId);
      }
    }

    setSales((prev) => [{ ...data, items }, ...prev]);
    return { ...data, items };
  };

  const deleteSale = async (id) => {
    if (currentUser?.role !== 'admin') throw new Error('Solo administradores pueden eliminar ventas');
    const { data: sale } = await supabase
      .from('sales').select('*').eq('id', id).single();
    if (!sale) return false;

    const items = parseJsonField(sale.items);
    for (const item of items) {
      const product = products.find(p => p.id === item.productId);
      if (product) {
        const newStock = product.stock + item.qty;
        await supabase.from('products').update({ stock: newStock }).eq('id', item.productId);
      }
    }

    const { error } = await supabase.from('sales').delete().eq('id', id);
    if (error) throw error;
    setSales((prev) => prev.filter((s) => s.id !== id));
    return true;
  };

  // ─ Usuarios (solo admin) ──
  const addUser = async ({ email, password, role }) => {
    if (currentUser?.role !== 'admin') throw new Error('Solo administradores pueden crear usuarios');
    if (users.length >= MAX_USERS) throw new Error(`Límite de ${MAX_USERS} usuarios alcanzado`);
    const emailExiste = users.some(u => u.email.toLowerCase() === email.toLowerCase());
    if (emailExiste) throw new Error('Ya existe un usuario con ese email');
    if (role === 'admin' && users.some(u => u.role === 'admin')) {
      throw new Error('Ya existe un administrador');
    }

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email, password, options: { data: { role } }
    });
    if (authError) throw authError;
    if (!authData.user) throw new Error('No se pudo crear el usuario');

    await new Promise(resolve => setTimeout(resolve, 1000));
    await supabase.from('users').update({ role }).eq('id', authData.user.id);

    const { data: usersData } = await supabase.from('users').select('*').order('created_at', { ascending: false });
    setUsers(usersData || []);
    return authData.user;
  };

  const updateUser = async (userId, { email, role }) => {
    if (currentUser?.role !== 'admin') throw new Error('Solo administradores pueden editar usuarios');
    const userActual = users.find(u => u.id === userId);
    if (userActual?.role === 'admin' && role !== 'admin') {
      throw new Error('No puedes quitar el rol de administrador');
    }
    if (role === 'admin' && users.some(u => u.role === 'admin' && u.id !== userId)) {
      throw new Error('Ya existe otro administrador');
    }

    const { error } = await supabase.from('users').update({ email, role }).eq('id', userId);
    if (error) throw error;

    const { data: usersData } = await supabase.from('users').select('*').order('created_at', { ascending: false });
    setUsers(usersData || []);
  };

  const deleteUser = async (userId) => {
    if (currentUser?.role !== 'admin') throw new Error('Solo administradores pueden eliminar usuarios');
    if (userId === user.id) throw new Error('No puedes eliminar tu propia cuenta');
    const { error } = await supabase.from('users').delete().eq('id', userId);
    if (error) throw error;
    setUsers((prev) => prev.filter((u) => u.id !== userId));
  };

  const updateConfig = (patch) => setConfig((prev) => ({ ...prev, ...patch }));
  const logout = async () => { await supabase.auth.signOut(); };

  if (!loaded && user) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontSize: '18px', color: '#6C5CE7' }}>
        Cargando Venty...
      </div>
    );
  }

  return (
    <StoreContext.Provider value={{
      user, currentUser, users, products, sales, config, categories,
      isAdmin: currentUser?.role === 'admin',
      addProduct, updateProduct, deleteProduct,
      addCategory, updateCategory, deleteCategory,
      registerSale, deleteSale,
      addUser, updateUser, deleteUser,
      updateConfig, logout,
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);