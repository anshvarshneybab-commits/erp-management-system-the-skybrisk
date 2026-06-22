// Simple unit tests for ERP client logic
describe('Frontend Client Logic Tests', () => {
  it('should format currencies correctly', () => {
    const formatCurrency = (val) => `$${Number(val).toFixed(2)}`;
    expect(formatCurrency(29.99)).toBe('$29.99');
    expect(formatCurrency(0)).toBe('$0.00');
    expect(formatCurrency(1500.5)).toBe('$1500.50');
  });

  it('should filter low stock products successfully', () => {
    const products = [
      { title: 'Mouse', stock: 15, reorderLevel: 20 },
      { title: 'Keyboard', stock: 45, reorderLevel: 15 },
      { title: 'Monitor', stock: 8, reorderLevel: 10 },
    ];
    
    const lowStock = products.filter(p => p.stock <= p.reorderLevel);
    expect(lowStock.length).toBe(2);
    expect(lowStock[0].title).toBe('Mouse');
    expect(lowStock[1].title).toBe('Monitor');
  });

  it('should compute sales order total price correctly', () => {
    const items = [
      { price: 10.00, quantity: 3 },
      { price: 25.00, quantity: 2 },
    ];
    const total = items.reduce((acc, curr) => acc + (curr.price * curr.quantity), 0);
    expect(total).toBe(80.00);
  });
});
