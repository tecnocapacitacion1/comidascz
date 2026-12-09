(() => {
  'use strict';

  const boton = document.getElementById('instalar-app');
  const ayuda = document.getElementById('ayuda-instalar');
  const mensaje = document.getElementById('instalar-mensaje');
  const listaPasos = document.getElementById('instalar-pasos');
  const modoApp = window.matchMedia('(display-mode: standalone)');
  const desdeArchivo = location.protocol === 'file:';
  const esAppleMovil = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const esAndroid = /Android/i.test(navigator.userAgent);

  let avisoInstalacion;
  let instalada = false;

  function actualizarBoton() {
    boton.hidden = instalada || modoApp.matches || navigator.standalone === true;
  }

  function mostrarPasos(introduccion, pasos = []) {
    mensaje.textContent = introduccion;
    listaPasos.replaceChildren(...pasos.map((paso) => {
      const item = document.createElement('li');
      item.textContent = paso;
      return item;
    }));
    listaPasos.hidden = pasos.length === 0;
    if (!ayuda.open) ayuda.showModal();
  }

  function mostrarAyuda() {
    if (desdeArchivo || !window.isSecureContext) {
      mostrarPasos('Abrí el enlace publicado del catálogo que empieza con https:// para instalar la app.');
    } else if (esAppleMovil) {
      mostrarPasos('Instalá el catálogo desde Safari.', [
        'Abrí este enlace en Safari y tocá Compartir. Según tu versión, Compartir puede estar dentro del menú de la página.',
        'Elegí «Agregar a pantalla de inicio».',
        'Si aparece «Abrir como app web», activá la opción. Luego tocá «Agregar».'
      ]);
    } else if (esAndroid) {
      mostrarPasos('Si abriste el enlace desde WhatsApp, abrilo en Chrome.', [
        'En Chrome, tocá los tres puntos de arriba.',
        'Elegí «Instalar app» o «Agregar a la pantalla principal» y confirmá.'
      ]);
    } else {
      mostrarPasos('Para instalarla en tu celular, abrí este mismo enlace desde el teléfono.', [
        'En Android, abrilo con Chrome y tocá «Instalar App».',
        'En iPhone, abrilo con Safari y usá Compartir → Agregar a pantalla de inicio.'
      ]);
    }
  }

  function marcarInstalada() {
    instalada = true;
    avisoInstalacion = undefined;
    if (ayuda.open) ayuda.close();
    actualizarBoton();
  }

  window.addEventListener('beforeinstallprompt', (evento) => {
    evento.preventDefault();
    if (instalada) return;
    avisoInstalacion = evento;
  });

  boton.addEventListener('click', async () => {
    if (!avisoInstalacion) {
      mostrarAyuda();
      return;
    }

    const aviso = avisoInstalacion;
    avisoInstalacion = undefined;
    boton.disabled = true;
    try {
      await aviso.prompt();
      if ((await aviso.userChoice).outcome === 'accepted') marcarInstalada();
    } catch {
      if (!instalada) mostrarAyuda();
    } finally {
      boton.disabled = false;
    }
  });

  window.addEventListener('appinstalled', marcarInstalada);
  window.addEventListener('pageshow', actualizarBoton);
  modoApp.addEventListener('change', actualizarBoton);
  actualizarBoton();

  if (window.isSecureContext && !desdeArchivo && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.warn('El catálogo no pudo preparar el acceso sin conexión.', error);
    });
  }
})();
