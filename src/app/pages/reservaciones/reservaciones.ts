import { Component, OnInit, OnDestroy, CUSTOM_ELEMENTS_SCHEMA, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-reservaciones',
  imports: [RouterLink],
  templateUrl: './reservaciones.html',
  styleUrl: './reservaciones.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  encapsulation: ViewEncapsulation.None
})
export class Reservaciones implements OnInit, OnDestroy {

  private ADMINS = [
    { nombre: 'Diana',   email: 'dianajsz@gmail.com',  password: 'dianajsz',  rol: 'admin' },
    { nombre: 'Marcos',  email: 'marcosarc@gmail.com',  password: 'marcosarc', rol: 'admin' },
    { nombre: 'Diego',   email: 'diegogh@gmail.com',    password: 'diegogh',   rol: 'admin' },
    { nombre: 'Vanessa', email: 'vanessaps@gmail.com',  password: 'vanessaps', rol: 'admin' },
    { nombre: 'Jazmín',  email: 'jazmincl@gmail.com',   password: 'jazmincl',  rol: 'admin' }
  ];

  ngOnInit() {
    document.body.classList.remove('modal-open');
setTimeout(() => {
  document.body.classList.add('loaded');
  const preloader = document.querySelector('[data-preaload]');
  if (preloader) preloader.classList.add('loaded'); // ← aquí
  this.iniciarSesion();
  this.iniciarAuth();
  this.iniciarFormulario();
  this.iniciarModales();
  this.iniciarReveal();
  this.iniciarFiltrosCampos();
}, 800);
  }

  ngOnDestroy() {
    document.body.classList.remove('modal-open', 'loaded');
  }

  /* ── localStorage helpers ── */
  getSesion() {
    try { return JSON.parse(localStorage.getItem('da_sesion') || 'null'); } catch { return null; }
  }
  getUsuarios(): any[] {
    try { return JSON.parse(localStorage.getItem('da_usuarios') || '[]'); } catch { return []; }
  }
  getReservaciones(): any[] {
    try { return JSON.parse(localStorage.getItem('da_reservaciones') || '[]'); } catch { return []; }
  }
  getBloqueados(): string[] {
    try { return JSON.parse(localStorage.getItem('da_bloqueados') || '[]'); } catch { return []; }
  }
  guardarReservaciones(lista: any[]) {
    localStorage.setItem('da_reservaciones', JSON.stringify(lista));
  }
  esBloqueado(email: string) { return this.getBloqueados().includes(email); }

  /* ── Sesión ── */
  iniciarSesion() {
    let sesion = this.getSesion();
    if (sesion && sesion.rol !== 'admin' && this.esBloqueado(sesion.email)) {
      localStorage.removeItem('da_sesion');
      sesion = null;
    }

    const elGuest    = document.getElementById('sessionGuest');
    const elUser     = document.getElementById('sessionUser');
    const elNombre   = document.getElementById('sessionNombre');
    const elBadge    = document.getElementById('sessionRoleBadge');
    const elAdmin    = document.getElementById('btnAdmin');
    const elMisRes   = document.getElementById('btnMisReservaciones');
    const formLock   = document.getElementById('formLock');
    const formWrap   = document.getElementById('reservationFormWrapper');
    const suspLock   = document.getElementById('formLockSuspended');

    if (sesion) {
      if (elGuest)  elGuest.style.display  = 'none';
      if (elUser)   elUser.style.display   = 'flex';
      if (elNombre) elNombre.textContent   = sesion.nombre;

      if (sesion.rol === 'admin') {
        if (elBadge) { elBadge.textContent = 'Administrador'; elBadge.className = 'session-role-badge badge-admin'; }
        if (elAdmin)  elAdmin.style.display  = 'flex';
        if (elMisRes) elMisRes.style.display = 'none';
      } else {
        if (elBadge) { elBadge.textContent = 'Cliente'; elBadge.className = 'session-role-badge badge-cliente'; }
        if (elAdmin)  elAdmin.style.display  = 'none';
        if (elMisRes) elMisRes.style.display = 'flex';
      }

      if (formLock) formLock.classList.add('hidden');
      if (suspLock) suspLock.style.display = 'none';
      if (formWrap) formWrap.classList.remove('form-locked');

      const campoNombre = document.getElementById('name') as HTMLInputElement;
      if (campoNombre && !campoNombre.value) campoNombre.value = sesion.nombre;

    } else {
      if (elGuest)  elGuest.style.display  = 'flex';
      if (elUser)   elUser.style.display   = 'none';
      if (elMisRes) elMisRes.style.display = 'none';
      if (formLock) formLock.classList.remove('hidden');
      if (formWrap) formWrap.classList.add('form-locked');
    }

    // Logout overlay
    document.getElementById('btnLogout')?.addEventListener('click', () => {
      document.getElementById('logoutOverlay')!.classList.add('active');
      document.body.classList.add('modal-open');
    });
    document.getElementById('btnLogoutSi')?.addEventListener('click', () => {
      localStorage.removeItem('da_sesion');
      document.getElementById('logoutOverlay')!.classList.remove('active');
      document.body.classList.remove('modal-open');
      this.mostrarToast('Sesión cerrada correctamente.', 'success');
      const campo = document.getElementById('name') as HTMLInputElement;
      if (campo) campo.value = '';
      this.iniciarSesion();
    });
    document.getElementById('btnLogoutNo')?.addEventListener('click', () => {
      document.getElementById('logoutOverlay')!.classList.remove('active');
      document.body.classList.remove('modal-open');
    });

    // Mis reservaciones
    document.getElementById('btnMisReservaciones')?.addEventListener('click', () => {
      this.abrirMisReservaciones();
    });

    // Form lock btn
    document.getElementById('formLockBtn')?.addEventListener('click', () => this.abrirModal('login'));
  }

  /* ── Auth modal ── */
  iniciarAuth() {
    const authOverlay = document.getElementById('authOverlay')!;

    // Abrir login desde session bar
    document.getElementById('btnAbrirLogin')?.addEventListener('click', () => this.abrirModal('login'));

    // Cerrar
    document.getElementById('authClose')?.addEventListener('click', () => this.cerrarModal());
    authOverlay.addEventListener('click', (e) => { if (e.target === authOverlay) this.cerrarModal(); });

    // Tabs
    document.querySelectorAll('.auth-tab').forEach(btn => {
      btn.addEventListener('click', () => this.cambiarTab((btn as HTMLElement).dataset['tab']!));
    });
    document.querySelectorAll('.auth-switch-btn').forEach(btn => {
      btn.addEventListener('click', () => this.cambiarTab((btn as HTMLElement).dataset['goto']!));
    });

    // Toggle password
    document.querySelectorAll('.toggle-pass').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = document.getElementById((btn as HTMLElement).dataset['target']!) as HTMLInputElement;
        if (!input) return;
        const mostrar = input.type === 'password';
        input.type = mostrar ? 'text' : 'password';
        btn.classList.toggle('showing', mostrar);
      });
    });

    // Login submit
    document.getElementById('loginForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.limpiarErroresAuth();
      const email = (document.getElementById('loginEmail') as HTMLInputElement).value.trim().toLowerCase();
      const pass  = (document.getElementById('loginPassword') as HTMLInputElement).value;

      if (!email || !pass) { this.setError('loginError', 'Por favor completa todos los campos.'); return; }

      let usuario: any = this.ADMINS.find(a => a.email === email && a.password === pass);
      if (!usuario) usuario = this.getUsuarios().find((c: any) => c.email === email && c.password === pass);

      if (!usuario) { this.setError('loginError', 'Correo o contraseña incorrectos.'); return; }
      if (this.esBloqueado(usuario.email) && usuario.rol !== 'admin') {
        this.setError('loginError', 'Tu cuenta ha sido suspendida. Contacta al restaurante: 271 702 5876.');
        return;
      }

      localStorage.setItem('da_sesion', JSON.stringify({ nombre: usuario.nombre, email: usuario.email, rol: usuario.rol || 'cliente' }));
      this.cerrarModal();
      this.iniciarSesion();
    });

    // Registro submit
    document.getElementById('registerForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.limpiarErroresAuth();
      const nombre = (document.getElementById('regNombre') as HTMLInputElement).value.trim();
      const email  = (document.getElementById('regEmail') as HTMLInputElement).value.trim().toLowerCase();
      const pass   = (document.getElementById('regPassword') as HTMLInputElement).value;

      if (!nombre || !email || !pass) { this.setError('registerError', 'Por favor completa todos los campos.'); return; }
      if (!/^[a-zA-ZÀ-ÿñÑüÜ\s'\-]{2,60}$/.test(nombre)) { this.setError('registerError', 'El nombre solo puede contener letras.'); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { this.setError('registerError', 'Ingresa un correo válido.'); return; }
      if (pass.length < 6) { this.setError('registerError', 'La contraseña debe tener al menos 6 caracteres.'); return; }
      if (this.ADMINS.some(a => a.email === email)) { this.setError('registerError', 'Este correo ya está registrado.'); return; }

      const clientes = this.getUsuarios();
      if (clientes.some((c: any) => c.email === email)) { this.setError('registerError', 'Ya existe una cuenta con ese correo.'); return; }

      clientes.push({ nombre, email, password: pass, rol: 'cliente' });
      localStorage.setItem('da_usuarios', JSON.stringify(clientes));
      localStorage.setItem('da_sesion', JSON.stringify({ nombre, email, rol: 'cliente' }));
      this.cerrarModal();
      this.iniciarSesion();
    });
  }

  abrirModal(tab: string) {
    this.cambiarTab(tab);
    document.getElementById('authOverlay')!.classList.add('active');
    document.body.classList.add('modal-open');
  }

  cerrarModal() {
    document.getElementById('authOverlay')!.classList.remove('active');
    document.body.classList.remove('modal-open');
    this.limpiarErroresAuth();
  }

  cambiarTab(tab: string) {
    document.querySelectorAll('.auth-tab').forEach(b => b.classList.toggle('active', (b as HTMLElement).dataset['tab'] === tab));
    document.querySelectorAll('.auth-panel').forEach(p => p.classList.remove('active'));
    document.getElementById(tab === 'login' ? 'panelLogin' : 'panelRegister')?.classList.add('active');
  }

  limpiarErroresAuth() {
    document.querySelectorAll('.auth-error').forEach(el => el.textContent = '');
  }

  setError(id: string, msg: string) {
    const el = document.getElementById(id);
    if (el) el.textContent = msg;
  }

  /* ── Formulario de reservación ── */
  iniciarFormulario() {
    const form = document.getElementById('reservationForm');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const sesion = this.getSesion();
      if (!sesion) { this.abrirModal('login'); return; }
      if (this.esBloqueado(sesion.email)) {
        this.mostrarToast('Tu cuenta está suspendida.', 'error');
        return;
      }

      const nombre   = (document.getElementById('name')    as HTMLInputElement).value.trim();
      const tel      = (document.getElementById('phone')   as HTMLInputElement).value.replace(/\D/g, '');
      const personas = (document.getElementById('person')  as HTMLSelectElement).value;
      const fecha    = (document.getElementById('date')    as HTMLInputElement).value;
      const hora     = (document.getElementById('time')    as HTMLSelectElement).value;
      const mensaje  = (document.getElementById('message') as HTMLTextAreaElement).value.trim();

      let valido = true;

      if (!nombre || !/^[a-zA-ZÀ-ÿñÑüÜ\s'\-]{2,60}$/.test(nombre)) {
        (document.getElementById('name') as HTMLElement).style.borderColor = 'hsl(0,60%,55%)';
        valido = false;
      }
      if (!tel || tel.length < 7) {
        (document.getElementById('phone') as HTMLElement).style.borderColor = 'hsl(0,60%,55%)';
        valido = false;
      }
      if (!personas) { (document.getElementById('person') as HTMLElement).style.borderColor = 'hsl(0,60%,55%)'; valido = false; }
      if (!fecha)    { (document.getElementById('date')   as HTMLElement).style.borderColor = 'hsl(0,60%,55%)'; valido = false; }
      if (!hora)     { (document.getElementById('time')   as HTMLElement).style.borderColor = 'hsl(0,60%,55%)'; valido = false; }

      if (fecha) {
        const p = fecha.split('-');
        if (new Date(Number(p[0]), Number(p[1])-1, Number(p[2])).getDay() === 1) {
          this.mostrarToast('Los lunes estamos cerrados.', 'error');
          valido = false;
        }
      }

      if (!valido) {
        form.style.animation = 'shakeForm 0.4s ease';
        setTimeout(() => form.style.animation = '', 400);
        this.mostrarToast('Por favor completa todos los campos correctamente.', 'error');
        return;
      }

      const submitBtn = form.querySelector('.submit-btn') as HTMLButtonElement;
      submitBtn.disabled = true;

      setTimeout(() => {
        const d    = new Date();
        const folio = `DA-${String(d.getFullYear()).slice(2)}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}-${Math.random().toString(36).toUpperCase().slice(2,6)}`;

        const reservacion = {
          id: folio, email: sesion.email, nombre, telefono: (document.getElementById('phone') as HTMLInputElement).value.trim(),
          personas, fecha, hora, mensaje, creadoEn: Date.now(), estado: 'pendiente'
        };

        const lista = this.getReservaciones();
        lista.push(reservacion);
        this.guardarReservaciones(lista);

        (form as HTMLFormElement).reset();
        const campoN = document.getElementById('name') as HTMLInputElement;
        if (campoN) campoN.value = sesion.nombre;
        submitBtn.disabled = false;

        const successMsg = document.getElementById('formSuccess')!;
        successMsg.innerHTML = `<ion-icon name="checkmark-circle-outline"></ion-icon>
          <div>
            <p>¡Reservación enviada! Te confirmamos pronto.</p>
            <p class="success-folio">Folio: <strong>${folio}</strong></p>
            <button class="success-ver-btn" id="btnVerRecibo">Ver recibo</button>
          </div>`;
        successMsg.classList.add('show');
        document.getElementById('btnVerRecibo')?.addEventListener('click', () => this.mostrarTicket(reservacion));
        this.mostrarToast('¡Reservación enviada! Folio: ' + folio, 'success');
        setTimeout(() => successMsg.classList.remove('show'), 8000);
      }, 900);
    });

    // Limpiar errores al editar
    form.querySelectorAll('.input-field').forEach(campo => {
      campo.addEventListener('input',  () => (campo as HTMLElement).style.borderColor = '');
      campo.addEventListener('change', () => (campo as HTMLElement).style.borderColor = '');
    });
  }

  /* ── Filtros de campos ── */
  iniciarFiltrosCampos() {
    const campoNombre = document.getElementById('name') as HTMLInputElement;
    if (campoNombre) {
      campoNombre.addEventListener('keypress', (e: KeyboardEvent) => {
        if (!/[a-zA-ZÀ-ÿñÑüÜ\s'\-]/.test(e.key)) {
          e.preventDefault();
          campoNombre.classList.add('field-shake');
          setTimeout(() => campoNombre.classList.remove('field-shake'), 350);
        }
      });
      campoNombre.addEventListener('input', () => {
        const val = campoNombre.value.replace(/[^a-zA-ZÀ-ÿñÑüÜ\s'\-]/g, '');
        if (val !== campoNombre.value) campoNombre.value = val;
      });
    }

    const campoTel = document.getElementById('phone') as HTMLInputElement;
    if (campoTel) {
      campoTel.addEventListener('input', () => {
        const solo = campoTel.value.replace(/\D/g, '').slice(0, 15);
        campoTel.value = solo.length === 10
          ? solo.slice(0,3) + ' ' + solo.slice(3,6) + ' ' + solo.slice(6)
          : solo;
      });
    }

    const campoFecha = document.getElementById('date') as HTMLInputElement;
    if (campoFecha) {
      const hoy = new Date();
      campoFecha.min = `${hoy.getFullYear()}-${String(hoy.getMonth()+1).padStart(2,'0')}-${String(hoy.getDate()).padStart(2,'0')}`;
      campoFecha.addEventListener('change', () => {
        if (!campoFecha.value) return;
        const p = campoFecha.value.split('-');
        const d = new Date(Number(p[0]), Number(p[1])-1, Number(p[2]));
        if (d.getDay() === 1) {
          this.mostrarToast('Los lunes estamos cerrados. Elige otro día.', 'error');
          campoFecha.value = '';
        }
      });
    }
  }

  /* ── Modales ── */
  iniciarModales() {
    // Ticket close
    document.getElementById('ticketClose')?.addEventListener('click', () => {
      document.getElementById('ticketOverlay')!.classList.remove('active');
      document.body.classList.remove('modal-open');
    });
    document.getElementById('ticketOverlay')?.addEventListener('click', (e) => {
      if (e.target === document.getElementById('ticketOverlay')) {
        document.getElementById('ticketOverlay')!.classList.remove('active');
        document.body.classList.remove('modal-open');
      }
    });

    // Mis reservaciones close
    document.getElementById('misresClose')?.addEventListener('click', () => {
      document.getElementById('misresOverlay')!.classList.remove('active');
      document.body.classList.remove('modal-open');
    });
    document.getElementById('misresOverlay')?.addEventListener('click', (e) => {
      if (e.target === document.getElementById('misresOverlay')) {
        document.getElementById('misresOverlay')!.classList.remove('active');
        document.body.classList.remove('modal-open');
      }
    });
    document.getElementById('misresNuevaBtn')?.addEventListener('click', () => {
      document.getElementById('misresOverlay')!.classList.remove('active');
      document.body.classList.remove('modal-open');
      document.getElementById('formulario')?.scrollIntoView({ behavior: 'smooth' });
    });

    // Cancel no
    document.getElementById('btnCancelarNo')?.addEventListener('click', () => {
      document.getElementById('cancelOverlay')!.classList.remove('active');
      document.body.classList.remove('modal-open');
      this.abrirMisReservaciones();
    });
    document.getElementById('cancelOverlay')?.addEventListener('click', (e) => {
      if (e.target === document.getElementById('cancelOverlay')) {
        document.getElementById('cancelOverlay')!.classList.remove('active');
        document.body.classList.remove('modal-open');
        this.abrirMisReservaciones();
      }
    });

    // ESC global
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.cerrarModal();
        ['ticketOverlay','misresOverlay','cancelOverlay','logoutOverlay','authOverlay'].forEach(id => {
          document.getElementById(id)?.classList.remove('active');
        });
        document.body.classList.remove('modal-open');
      }
    });
  }

  /* ── Ticket / Recibo ── */
  mostrarTicket(r: any) {
    const esCancelada  = r.estado === 'cancelada';
    const esConfirmada = r.estado === 'confirmada';
    const badge = document.getElementById('ticketBadge')!;
    const label = document.getElementById('ticketEstadoLabel')!;

    if (esCancelada) {
      badge.className = 'ticket-badge badge-cancelada';
      badge.querySelector('ion-icon')!.setAttribute('name', 'close-circle-outline');
      label.textContent = 'Cancelada';
    } else if (esConfirmada) {
      badge.className = 'ticket-badge badge-confirmada';
      badge.querySelector('ion-icon')!.setAttribute('name', 'checkmark-circle-outline');
      label.textContent = 'Confirmada ✓';
    } else {
      badge.className = 'ticket-badge badge-pendiente';
      badge.querySelector('ion-icon')!.setAttribute('name', 'time-outline');
      label.textContent = 'Pendiente de confirmación';
    }

    const p = r.fecha.split('-');
    const DIAS  = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
    const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    const fechaObj = new Date(Number(p[0]), Number(p[1])-1, Number(p[2]));
    const fechaFmt = `${DIAS[fechaObj.getDay()]} ${p[2]} de ${MESES[fechaObj.getMonth()]} de ${p[0]}`;

    const d = new Date(r.creadoEn);
    const creadoFmt = `Creada el ${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()} a las ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;

    document.getElementById('ticketFolio')!.textContent    = r.id;
    document.getElementById('ticketNombre')!.textContent   = r.nombre;
    document.getElementById('ticketTel')!.textContent      = r.telefono;
    document.getElementById('ticketFecha')!.textContent    = fechaFmt;
    document.getElementById('ticketHora')!.textContent     = r.hora + ' hrs';
    document.getElementById('ticketPersonas')!.textContent = r.personas + ' persona' + (r.personas !== '1' ? 's' : '');
    document.getElementById('ticketCreado')!.textContent   = creadoFmt;

    const mensajeLi = document.getElementById('ticketMensajeLi')!;
    if (r.mensaje) {
      document.getElementById('ticketMensaje')!.textContent = r.mensaje;
      mensajeLi.style.display = 'flex';
    } else {
      mensajeLi.style.display = 'none';
    }

    document.getElementById('ticketOverlay')!.classList.add('active');
    document.body.classList.add('modal-open');
  }

  /* ── Mis reservaciones ── */
  abrirMisReservaciones() {
    const sesion = this.getSesion();
    if (!sesion) return;

    const todas = this.getReservaciones();
    const mias  = todas.filter((r: any) => r.email === sesion.email)
      .sort((a: any, b: any) => {
        if (a.estado === 'cancelada' && b.estado !== 'cancelada') return 1;
        if (a.estado !== 'cancelada' && b.estado === 'cancelada') return -1;
        return new Date(a.fecha).getTime() - new Date(b.fecha).getTime();
      });

    const body     = document.getElementById('misresBody')!;
    const subtitle = document.getElementById('misresSubtitle')!;
    subtitle.textContent = sesion.nombre;

    const DIAS  = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
    const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

    if (!mias.length) {
      body.innerHTML = `<div class="misres-empty">
        <ion-icon name="calendar-outline"></ion-icon>
        <p>Aún no tienes reservaciones.</p>
        <p class="misres-empty-sub">¡Haz tu primera reservación ahora!</p>
      </div>`;
    } else {
      body.innerHTML = `<ul class="misres-list">${mias.map((r: any) => {
        const esCancelada  = r.estado === 'cancelada';
        const esConfirmada = r.estado === 'confirmada';
        const p = r.fecha.split('-');
        const fechaObj = new Date(Number(p[0]), Number(p[1])-1, Number(p[2]));
        const esPasada = fechaObj.getTime() < Date.now() && !esCancelada;
        const fechaFmt = `${DIAS[fechaObj.getDay()]} ${p[2]} de ${MESES[fechaObj.getMonth()]} de ${p[0]}`;

        const badge = esCancelada
          ? `<span class="misres-badge badge-cancelada"><ion-icon name="close-circle-outline"></ion-icon> Cancelada</span>`
          : esConfirmada
            ? `<span class="misres-badge badge-confirmada"><ion-icon name="checkmark-circle-outline"></ion-icon> Confirmada</span>`
            : esPasada
              ? `<span class="misres-badge badge-pasada"><ion-icon name="time-outline"></ion-icon> Pasada</span>`
              : `<span class="misres-badge badge-pendiente"><ion-icon name="time-outline"></ion-icon> Pendiente</span>`;

        return `<li class="misres-item${esCancelada ? ' item-cancelada' : ''}${esConfirmada ? ' item-confirmada' : ''}">
          <div class="misres-item-top">
            <div class="misres-item-folio">
              <span class="misres-folio-num">${r.id}</span>${badge}
            </div>
            <div class="misres-item-actions">
              <button class="misres-action-btn btn-ver" data-id="${r.id}">
                <ion-icon name="receipt-outline"></ion-icon><span>Recibo</span>
              </button>
              ${!esCancelada && !esPasada ? `<button class="misres-action-btn btn-cancelar" data-id="${r.id}">
                <ion-icon name="trash-outline"></ion-icon><span>Cancelar</span>
              </button>` : ''}
            </div>
          </div>
          <ul class="misres-item-data">
            <li><ion-icon name="calendar-outline"></ion-icon><span>${fechaFmt}</span></li>
            <li><ion-icon name="time-outline"></ion-icon><span>${r.hora} hrs</span></li>
            <li><ion-icon name="people-outline"></ion-icon><span>${r.personas} persona${r.personas !== '1' ? 's' : ''}</span></li>
          </ul>
          ${r.mensaje ? `<p class="misres-item-nota"><ion-icon name="chatbubble-outline"></ion-icon> ${r.mensaje}</p>` : ''}
        </li>`;
      }).join('')}</ul>`;

      body.querySelectorAll('.btn-ver').forEach(btn => {
        btn.addEventListener('click', () => {
          const res = this.getReservaciones().find((x: any) => x.id === (btn as HTMLElement).dataset['id']);
          if (res) this.mostrarTicket(res);
        });
      });

      body.querySelectorAll('.btn-cancelar').forEach(btn => {
        btn.addEventListener('click', () => {
          const res = this.getReservaciones().find((x: any) => x.id === (btn as HTMLElement).dataset['id']);
          if (res) {
            document.getElementById('misresOverlay')!.classList.remove('active');
            this.abrirCancelarCompleto(res);
          }
        });
      });
    }

    document.getElementById('misresOverlay')!.classList.add('active');
    document.body.classList.add('modal-open');
  }

  /* ── Política de cancelación ── */
  calcularPolitica(r: any) {
    const p = r.fecha.split('-');
    const h = (r.hora || '00:00').split(':');
    const fechaRes = new Date(Number(p[0]), Number(p[1])-1, Number(p[2]), Number(h[0]), Number(h[1]));
    const horas = (fechaRes.getTime() - Date.now()) / 3600000;

    if (horas < 0)   return { tipo: 'pasada',  icono: 'time-outline',             titulo: 'Esta reservación ya pasó',        mensaje: 'La fecha ya transcurrió. No aplica cancelación.',                                 permitir: false };
    if (horas >= 24) return { tipo: 'libre',   icono: 'checkmark-circle-outline', titulo: 'Cancelación gratuita',            mensaje: 'Tu reservación es en más de 24 horas. Puedes cancelarla sin costo.',              permitir: true  };
    if (horas >= 12) return { tipo: 'parcial', icono: 'alert-circle-outline',     titulo: 'Cancelación con aviso tardío',    mensaje: 'Menos de 24 horas. Se registrará un aviso tardío. Llámanos al 271 702 5876.',     permitir: true  };
    return             { tipo: 'urgente', icono: 'warning-outline',           titulo: 'Cancelación de último momento',   mensaje: 'Menos de 12 horas. Quedará como inasistencia. Llama al 271 702 5876.',          permitir: true  };
  }

  abrirCancelarCompleto(r: any) {
    const politica = this.calcularPolitica(r);
    document.getElementById('cancelFolioLabel')!.textContent = r.id;

    document.getElementById('cancelPolicy')!.innerHTML = `
      <div class="cancel-policy-inner policy-${politica.tipo}">
        <ion-icon name="${politica.icono}"></ion-icon>
        <div>
          <p class="policy-titulo">${politica.titulo}</p>
          <p class="policy-mensaje">${politica.mensaje}</p>
        </div>
      </div>`;

    const btnSi = document.getElementById('btnCancelarSi') as HTMLButtonElement;
    const nuevoBtn = btnSi.cloneNode(true) as HTMLButtonElement;
    btnSi.parentNode!.replaceChild(nuevoBtn, btnSi);
    nuevoBtn.disabled      = !politica.permitir;
    nuevoBtn.style.opacity = politica.permitir ? '1' : '0.4';

    if (politica.permitir) {
      nuevoBtn.addEventListener('click', () => {
        const lista = this.getReservaciones();
        const idx   = lista.findIndex((x: any) => x.id === r.id);
        if (idx > -1) { lista[idx].estado = 'cancelada'; lista[idx].canceladoEn = Date.now(); }
        this.guardarReservaciones(lista);
        document.getElementById('cancelOverlay')!.classList.remove('active');
        document.body.classList.remove('modal-open');
        this.mostrarToast('Reservación cancelada. Folio: ' + r.id, 'info');
      });
    }

    document.getElementById('cancelOverlay')!.classList.add('active');
    document.body.classList.add('modal-open');
  }

  /* ── Reveal ── */
  iniciarReveal() {
    setTimeout(() => {
      document.querySelectorAll('.res-reveal').forEach((el, i) => {
        setTimeout(() => el.classList.add('is-visible'), i * 300);
      });
      setTimeout(() => document.querySelector('.res-contact-strip')?.classList.add('is-visible'), 1100);
    }, 100);

    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('is-visible'); });
    }, { threshold: 0.1 });
    document.querySelectorAll('.form-reveal').forEach(el => observer.observe(el));
  }

  /* ── Toast ── */
  mostrarToast(msg: string, tipo: string) {
    const toast = document.getElementById('resToast')!;
    toast.textContent = msg;
    toast.className   = `res-toast res-toast--${tipo} show`;
    clearTimeout((toast as any)._t);
    (toast as any)._t = setTimeout(() => toast.classList.remove('show'), 4000);
  }
}