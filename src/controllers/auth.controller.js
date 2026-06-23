const bcrypt = require('bcryptjs');
const { User, Role } = require('../models');
const { signToken } = require('../middleware/auth');

exports.register = async (req, res) => {
  try {
    const { nombre, email, password } = req.body;

    if (!nombre || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Nombre, email y contraseña son requeridos',
        data: null,
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'La contraseña debe tener al menos 6 caracteres',
        data: null,
      });
    }

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'El email ya está registrado',
        data: null,
      });
    }

    const customerRole = await Role.findOne({ where: { name: 'CUSTOMER' } });
    if (!customerRole) {
      return res.status(500).json({
        success: false,
        message: 'Rol CUSTOMER no configurado',
        data: null,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      nombre,
      email,
      password: hashedPassword,
      roleId: customerRole.id,
    });

    const role = await Role.findByPk(customerRole.id);
    const token = signToken({
      sub: user.id,
      email: user.email,
      nombre: user.nombre,
      role: role.name,
    });

    res.status(201).json({
      success: true,
      message: 'Usuario registrado correctamente',
      data: {
        token,
        user: {
          id: user.id,
          nombre: user.nombre,
          email: user.email,
          role: role.name,
        },
      },
    });
  } catch (error) {
    console.error('Error al registrar:', error);
    res.status(500).json({
      success: false,
      message: 'Error al registrar usuario',
      data: null,
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email y contraseña son requeridos',
        data: null,
      });
    }

    const user = await User.scope('withPassword').findOne({
      where: { email },
      include: [{ model: Role, as: 'role' }],
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas',
        data: null,
      });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas',
        data: null,
      });
    }

    const token = signToken({
      sub: user.id,
      email: user.email,
      nombre: user.nombre,
      role: user.role.name,
    });

    res.json({
      success: true,
      message: 'Inicio de sesión exitoso',
      data: {
        token,
        user: {
          id: user.id,
          nombre: user.nombre,
          email: user.email,
          role: user.role.name,
        },
      },
    });
  } catch (error) {
    console.error('Error al iniciar sesión:', error);
    res.status(500).json({
      success: false,
      message: 'Error al iniciar sesión',
      data: null,
    });
  }
};

exports.me = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.sub, {
      include: [{ model: Role, as: 'role' }],
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado',
        data: null,
      });
    }

    res.json({
      success: true,
      message: 'Usuario obtenido correctamente',
      data: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        role: user.role.name,
      },
    });
  } catch (error) {
    console.error('Error al obtener usuario:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener usuario',
      data: null,
    });
  }
};
