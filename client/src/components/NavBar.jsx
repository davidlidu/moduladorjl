import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export default function NavBar() {
  const location = useLocation();

  const linkClass = (path) =>
    `px-3 py-2 rounded-lg font-semibold text-sm transition ${
      location.pathname === path
        ? 'bg-blue-600 text-white'
        : 'text-gray-700 hover:bg-gray-200'
    }`;

  return (
    <nav className="bg-white shadow">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="text-xl font-bold text-blue-600">
          ModuladorJL
        </Link>
        <div className="flex gap-1">
          <Link to="/" className={linkClass('/')}>Inicio</Link>
          <Link to="/nuevo" className={linkClass('/nuevo')}>Nuevo</Link>
          <Link to="/proyectos" className={linkClass('/proyectos')}>Proyectos</Link>
          <Link to="/configuracion" className={linkClass('/configuracion')}>⚙️ Configuración</Link>
        </div>
      </div>
    </nav>
  );
}
