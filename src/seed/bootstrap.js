const bcrypt = require('bcryptjs');
const { Role, User, Category, Product } = require('../models');

const categories = [
  { nombre: 'Laptops', descripcion: 'Computadoras portátiles' },
  { nombre: 'Periféricos', descripcion: 'Mouse, teclados y accesorios' },
  { nombre: 'Monitores', descripcion: 'Pantallas y displays' },
  { nombre: 'Audio', descripcion: 'Auriculares y altavoces' },
  { nombre: 'Wearables', descripcion: 'Smartwatches y pulseras' },
];

const products = [
  {
    nombre: 'Laptop HP Pavilion 15',
    precio: 899.99,
    descripcion: 'Laptop con procesador Intel Core i5, 8GB RAM y 512GB SSD',
    imageUrl: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&q=80',
    categoryIndex: 0,
  },
  {
    nombre: 'Mouse Logitech MX Master 3',
    precio: 99.99,
    descripcion: 'Mouse inalámbrico ergonómico con scroll MagSpeed',
    imageUrl: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&q=80',
    categoryIndex: 1,
  },
  {
    nombre: 'Teclado Mecánico Keychron K2',
    precio: 89.99,
    descripcion: 'Teclado mecánico compacto con switches Gateron',
    imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&q=80',
    categoryIndex: 1,
  },
  {
    nombre: 'Monitor Samsung 27" 4K',
    precio: 349.99,
    descripcion: 'Monitor UHD con panel IPS y FreeSync',
    imageUrl: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800&q=80',
    categoryIndex: 2,
  },
  {
    nombre: 'Auriculares Sony WH-1000XM5',
    precio: 399.99,
    descripcion: 'Auriculares con cancelación de ruido activa',
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
    categoryIndex: 3,
  },
  {
    nombre: 'Smartwatch Xiaomi Mi Band 9',
    precio: 199.9,
    descripcion: 'Pulsera inteligente con monitoreo de salud',
    imageUrl: 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=800&q=80',
    categoryIndex: 4,
  },
];

async function bootstrap() {
  const sequelize = require('../config/database');

  try {
    const [columns] = await sequelize.query("SHOW COLUMNS FROM products LIKE 'imagen'");
    if (columns.length > 0) {
      await sequelize.query(
        'UPDATE products SET imageUrl = imagen WHERE imageUrl IS NULL AND imagen IS NOT NULL'
      );
    }
  } catch {
    // Tabla aún no existe
  }

  const roleCount = await Role.count();
  if (roleCount === 0) {
    await Role.bulkCreate([{ name: 'CUSTOMER' }, { name: 'ADMIN' }]);
    console.log('✓ Roles creados');
  }

  const adminRole = await Role.findOne({ where: { name: 'ADMIN' } });
  const customerRole = await Role.findOne({ where: { name: 'CUSTOMER' } });

  const adminExists = await User.unscoped().findOne({ where: { email: 'admin@marketplace.com' } });
  if (!adminExists) {
    await User.create({
      nombre: 'Administrador',
      email: 'admin@marketplace.com',
      password: await bcrypt.hash('admin123', 10),
      roleId: adminRole.id,
    });
    console.log('✓ Usuario admin creado (admin@marketplace.com / admin123)');
  }

  const customerExists = await User.unscoped().findOne({ where: { email: 'cliente@marketplace.com' } });
  if (!customerExists) {
    await User.create({
      nombre: 'Cliente Demo',
      email: 'cliente@marketplace.com',
      password: await bcrypt.hash('customer123', 10),
      roleId: customerRole.id,
    });
    console.log('✓ Usuario customer creado (cliente@marketplace.com / customer123)');
  }

  const categoryCount = await Category.count();
  let categoryRecords = await Category.findAll({ order: [['id', 'ASC']] });
  if (categoryCount === 0) {
    categoryRecords = await Category.bulkCreate(categories);
    console.log('✓ Categorías creadas');
  }

  const productCount = await Product.count();
  if (productCount === 0) {
    await Product.bulkCreate(
      products.map((p) => ({
        nombre: p.nombre,
        precio: p.precio,
        descripcion: p.descripcion,
        imageUrl: p.imageUrl,
        categoryId: categoryRecords[p.categoryIndex].id,
      }))
    );
    console.log('✓ Productos creados');
  }

  // Restaurar imageUrl y categoryId en productos existentes
  const existingProducts = await Product.findAll();
  let restored = 0;
  for (const product of existingProducts) {
    const match = products.find((p) => p.nombre === product.nombre);
    if (!match) continue;

    const updates = {};
    if (!product.imageUrl && match.imageUrl) updates.imageUrl = match.imageUrl;
    if (!product.categoryId && categoryRecords[match.categoryIndex]) {
      updates.categoryId = categoryRecords[match.categoryIndex].id;
    }

    if (Object.keys(updates).length > 0) {
      await product.update(updates);
      restored += 1;
    }
  }
  if (restored > 0) {
    console.log(`✓ ${restored} producto(s) actualizados con imagen/categoría`);
  }
}

module.exports = bootstrap;
