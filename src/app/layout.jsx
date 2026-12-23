import './globals.css';

export const metadata = {
  title: 'AssetSlim - Optimización y Conversión de Imágenes por Lotes',
  description: 'Aplicación web local para optimizar y convertir imágenes para proyectos y videojuegos.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="bg-bg text-text-primary min-h-screen antialiased selection:bg-primary-container selection:text-on-primary-container">
        {children}
      </body>
    </html>
  );
}
