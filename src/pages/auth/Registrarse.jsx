import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Swal from 'sweetalert2';
import '../../assets/css/elite-dark.css';

const DOMINIOS_PERMITIDOS = ['@gmail.com', '@outlook.com', '@hotmail.com'];

export default function Registrarse() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ nombre: '', email: '', password: '' });

  // Limpia los campos cada vez que se entra a crear una cuenta nueva
  useEffect(() => {
    setForm({ nombre: '', email: '', password: '' });
  }, []);

  const manejarRegistro = async (e) => {
    e.preventDefault();

    const nombreLimpio = form.nombre.trim();
    const emailLimpio = form.email.trim().toLowerCase();
    const passwordLimpia = form.password;

    if (!nombreLimpio || !emailLimpio || !passwordLimpia.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Campos incompletos',
        text: 'Por favor completa todos los campos.',
        background: '#131826',
        color: '#ffffff',
        confirmButtonColor: '#7c3aed',
      });
      return;
    }

    const partesCorreo = emailLimpio.split('@');
    const tieneDominioValido =
      partesCorreo.length === 2 &&
      partesCorreo[0].length > 0 &&
      DOMINIOS_PERMITIDOS.some((dominio) => emailLimpio.endsWith(dominio));

    if (!tieneDominioValido) {
      Swal.fire({
        icon: 'error',
        title: 'Correo no permitido',
        text: 'Solo se permiten correos válidos de @gmail.com, @outlook.com o @hotmail.com.',
        background: '#131826',
        color: '#ffffff',
        confirmButtonColor: '#7c3aed',
        confirmButtonText: 'Corregir correo',
      });
      return;
    }

    const cuentasGuardadas = JSON.parse(localStorage.getItem('usuarios_elite') || '[]');

    const correoYaExiste = cuentasGuardadas.some(
      (c) => String(c.correo || '').trim().toLowerCase() === emailLimpio
    );

    if (correoYaExiste) {
      Swal.fire({
        icon: 'error',
        title: 'Correo ya registrado',
        text: 'Este correo ya tiene una cuenta creada. Intenta registrarte con un correo diferente.',
        background: '#131826',
        color: '#ffffff',
        confirmButtonColor: '#7c3aed',
        confirmButtonText: 'Usar otro correo',
      });
      return;
    }

    const nombreYaExiste = cuentasGuardadas.some(
      (c) => String(c.nombre || '').trim().toLowerCase() === nombreLimpio.toLowerCase()
    );

    if (nombreYaExiste) {
      Swal.fire({
        icon: 'error',
        title: 'Nombre ya en uso',
        text: 'Ya existe una cuenta con ese nombre. Escribe un nombre diferente para crear otra cuenta.',
        background: '#131826',
        color: '#ffffff',
        confirmButtonColor: '#7c3aed',
        confirmButtonText: 'Cambiar nombre',
      });
      return;
    }

    const nuevaCuenta = {
      id: Date.now(),
      nombre: nombreLimpio,
      usuario: nombreLimpio,
      correo: emailLimpio,
      password: passwordLimpia,
      rol: 'usuario',
    };

    localStorage.setItem('usuarios_elite', JSON.stringify([nuevaCuenta, ...cuentasGuardadas]));
    setForm({ nombre: '', email: '', password: '' });

    await Swal.fire({
      icon: 'success',
      title: '¡Registro exitoso!',
      text: `Cuenta única creada para ${nombreLimpio} (${emailLimpio}). Ahora puedes iniciar sesión.`,
      background: '#131826',
      color: '#ffffff',
      confirmButtonColor: '#00ff66',
      confirmButtonText: '<span style="color:#070a12;font-weight:800;">Ir a iniciar sesión</span>',
      timer: 1600,
      showConfirmButton: false,
    });

    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', backgroundColor: '#0b0f19', fontFamily: 'Inter, sans-serif', width: '100%' }}>
      <div style={{ width: '100%', maxWidth: '480px', backgroundColor: '#131826', padding: '40px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 20px 40px rgba(0,0,0,0.6)' }}>
        
        <div style={{ fontSize: '1.4rem', fontWeight: '900', letterSpacing: '1px', marginBottom: '8px', textAlign: 'center' }}>
          <span style={{ color: '#fff' }}>ELITE</span><span style={{ color: '#00ff66' }}>GAMES</span>
        </div>
        <h2 style={{ color: '#fff', fontSize: '1.2rem', fontWeight: '700', textAlign: 'center', marginBottom: '4px' }}>Crea tu cuenta</h2>
        <p style={{ color: '#94a3b8', fontSize: '0.82rem', textAlign: 'center', marginBottom: '24px' }}>Usa un correo @gmail.com, @outlook.com o @hotmail.com</p>

        <form onSubmit={manejarRegistro} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', color: '#cbd5e1', fontSize: '0.78rem', marginBottom: '6px' }}>Nombre completo</label>
            <input 
              type="text" 
              name="eg_reg_nombre"
              autoComplete="off"
              required 
              placeholder="Ej. Santiago Palacio"
              value={form.nombre} 
              onChange={(e) => setForm({ ...form, nombre: e.target.value })} 
              style={{ width: '100%', padding: '10px 14px', backgroundColor: '#1a2236', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff', outline: 'none', fontSize: '0.9rem', boxSizing: 'border-box' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', color: '#cbd5e1', fontSize: '0.78rem', marginBottom: '6px' }}>Correo electrónico</label>
            <input 
              type="email" 
              name="eg_reg_email"
              autoComplete="off"
              required 
              placeholder="nombre@gmail.com o @outlook.com"
              value={form.email} 
              onChange={(e) => setForm({ ...form, email: e.target.value })} 
              style={{ width: '100%', padding: '10px 14px', backgroundColor: '#1a2236', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff', outline: 'none', fontSize: '0.9rem', boxSizing: 'border-box' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', color: '#cbd5e1', fontSize: '0.78rem', marginBottom: '6px' }}>Contraseña</label>
            <input 
              type="password" 
              name="eg_reg_pass"
              autoComplete="new-password"
              required 
              placeholder="••••••••"
              value={form.password} 
              onChange={(e) => setForm({ ...form, password: e.target.value })} 
              style={{ width: '100%', padding: '10px 14px', backgroundColor: '#1a2236', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff', outline: 'none', fontSize: '0.9rem', boxSizing: 'border-box' }}
            />
          </div>
          <button type="submit" style={{ width: '100%', padding: '12px', background: 'linear-gradient(135deg, #00ff66 0%, #00cc52 100%)', color: '#0b0f19', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', marginTop: '6px', fontSize: '0.9rem' }}>
            Registrarse
          </button>
        </form>

        <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '0.82rem', color: '#94a3b8' }}>
          ¿Ya tienes una cuenta? <Link to="/login" style={{ color: '#00ff66', textDecoration: 'none', fontWeight: '600' }}>Inicia sesión</Link>
        </div>

      </div>
    </div>
  );
}