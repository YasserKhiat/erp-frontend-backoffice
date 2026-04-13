import { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { endpoints } from '../../lib/endpoints';
import { Modal } from '../../components/feedback/Modal';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Input } from '../../components/ui/Input';
import { toast } from 'sonner';
import { OrderType } from '../../constants';

interface MenuItem {
  id: string;
  name: string;
  price: number | string;
}

interface TableInfo {
  id: string;
  code: string;
}

export function CreateOrderModal({ open, onClose, onSuccess }: { open: boolean; onClose: () => void; onSuccess: () => void }) {
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<TableInfo[]>([]);

  const [orderType, setOrderType] = useState<string>(OrderType.DINE_IN);
  const [tableId, setTableId] = useState<string>('');
  const [cart, setCart] = useState<{ menuItemId: string; quantity: number }[]>([]);
  const [selectedItem, setSelectedItem] = useState<string>('');
  const [selectedQuantity, setSelectedQuantity] = useState<number>(1);

  useEffect(() => {
    if (open) {
      setCart([]);
      setOrderType(OrderType.DINE_IN);
      setTableId('');
      setSelectedItem('');
      setSelectedQuantity(1);
      
      const fetchDeps = async () => {
        setFetching(true);
        try {
          const [menuRes, tablesRes] = await Promise.all([
            api.get(endpoints.menu.list),
            api.get(endpoints.tables.list)
          ]);
          setMenuItems(Array.isArray(menuRes.data?.data || menuRes.data) ? (menuRes.data?.data || menuRes.data) : []);
          setTables(Array.isArray(tablesRes.data?.data || tablesRes.data) ? (tablesRes.data?.data || tablesRes.data) : []);
        } catch (err) {
          toast.error('Failed to load menu or tables');
        } finally {
          setFetching(false);
        }
      };
      fetchDeps();
    }
  }, [open]);

  const handleAddToCart = () => {
    if (!selectedItem || selectedQuantity < 1) return;
    setCart(prev => {
      const existing = prev.find(p => p.menuItemId === selectedItem);
      if (existing) {
        return prev.map(p => p.menuItemId === selectedItem ? { ...p, quantity: p.quantity + selectedQuantity } : p);
      }
      return [...prev, { menuItemId: selectedItem, quantity: selectedQuantity }];
    });
    setSelectedItem('');
    setSelectedQuantity(1);
  };

  const handleRemoveFromCart = (id: string) => {
    setCart(prev => prev.filter(p => p.menuItemId !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      toast.error('Cart is empty. Add items to create an order.');
      return;
    }

    // Business validation
    if (orderType === OrderType.DINE_IN && !tableId) {
      toast.error('DINE_IN orders require a table to be selected.');
      return;
    }

    setLoading(true);
    try {
      // 1. Clear cart
      await api.post(endpoints.orders.cartClear);

      // 2. Add each item to cart
      for (const item of cart) {
        await api.post(endpoints.orders.cartCreateItem, item);
      }

      // 3. Place order
      await api.post(endpoints.orders.create, {
        orderType,
        ...(tableId ? { tableId } : {})
      });

      toast.success('Order created successfully!');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.serverMessage || err.message || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create POS Order">
      {fetching ? (
        <div style={{ padding: 20, textAlign: 'center' }}>Loading modules...</div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: 13, marginBottom: 4, fontWeight: 500 }}>Order Type</label>
              <Select
                options={[
                  { value: OrderType.DINE_IN, label: 'Dine In' },
                  { value: OrderType.TAKEAWAY, label: 'Takeaway' },
                  { value: OrderType.DELIVERY, label: 'Delivery' }
                ]}
                value={orderType}
                onChange={(e) => setOrderType(e.target.value)}
                required
              />
            </div>
            {orderType === OrderType.DINE_IN && (
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontSize: 13, marginBottom: 4, fontWeight: 500 }}>Table (Required)</label>
                <Select
                  options={[{ value: '', label: 'Select a table' }, ...tables.map(t => ({ value: t.id, label: t.code }))]}
                  value={tableId}
                  onChange={(e) => setTableId(e.target.value)}
                  required={orderType === OrderType.DINE_IN}
                />
              </div>
            )}
          </div>

          <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 16 }}>
            <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Cart Items</h4>
            
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <div style={{ flex: 2 }}>
                <Select
                  options={[{ value: '', label: 'Select menu item' }, ...menuItems.map(m => ({ value: m.id, label: m.name }))]}
                  value={selectedItem}
                  onChange={(e) => setSelectedItem(e.target.value)}
                />
              </div>
              <div style={{ width: 80 }}>
                <Input
                  type="number"
                  min={1}
                  value={selectedQuantity.toString()}
                  onChange={(e) => setSelectedQuantity(parseInt(e.target.value) || 1)}
                />
              </div>
              <Button type="button" variant="secondary" onClick={handleAddToCart} disabled={!selectedItem}>Add</Button>
            </div>

            {cart.length > 0 && (
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {cart.map((c, i) => {
                  const m = menuItems.find(mi => mi.id === c.menuItemId);
                  return (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '8px 12px', background: 'var(--color-bg-subtle)', borderRadius: 6 }}>
                      <span>{m?.name || 'Unknown'} x {c.quantity}</span>
                      <button type="button" onClick={() => handleRemoveFromCart(c.menuItemId)} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', outline: 'none' }}>Remove</button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 16 }}>
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={loading}>Place Order</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
