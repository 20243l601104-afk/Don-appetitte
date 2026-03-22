import { Component, OnInit, CUSTOM_ELEMENTS_SCHEMA, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-admin',
  imports: [RouterLink],
  templateUrl: './admin.html',
  styleUrl: './admin.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  encapsulation: ViewEncapsulation.None
})
export class Admin implements OnInit {

  private filtroRes    = 'all';
  private busquedaRes  = '';
  private filtroCli    = 'all';
  private busquedaCli  = '';
  private filtroRevs   = 'all';
  private busquedaRevs = '';
  private confirmCallback: (() => void) | null = null;
  private notaEmailAct: string | null = null;

  ngOnInit() {
    document.body.classList.add('loaded');
    document.body.style.height = 'auto';

    // Verificar acceso
    const sesion = this.getSesion();
    if (!sesion || sesion.rol !== 'admin') {
      window.location.href = '/reservaciones';
      return;
    }

    const headerNombre = document.getElementById('headerNombre');
    if (headerNombre) headerNombre.textContent = sesion.nombre;

    setTimeout(() => {
      this.iniciarSidebar();
      this.iniciarNavPaneles();
      this.iniciarModales();
      this.iniciarFiltros();
      this.mostrarFecha();
      this.renderDashboard();
    }, 100);
  }

  /* ── Helpers localStorage ── */
  getSesion() {
    try { return JSON.parse(localStorage.getItem('da_sesion') || 'null'); } catch { return null; }
  }
  getReservaciones(): any[] {
    try { return JSON.parse(localStorage.getItem('da_reservaciones') || '[]'); } catch { return []; }
  }
  getClientes(): any[] {
    try { return JSON.parse(localStorage.getItem('da_usuarios') || '[]'); } catch { return []; }
  }
  getResenas(): any[] {
    try { return JSON.parse(localStorage.getItem('da_resenas') || '[]'); } catch { return []; }
  }
  getBloqueados(): string[] {
    try { return JSON.parse(localStorage.getItem('da_bloqueados') || '[]'); } catch { return []; }
  }
  getNotasClientes(): any {
    try { return JSON.parse(localStorage.getItem('da_notas_cli') || '{}'); } catch { return {}; }
  }
  guardarReservaciones(lista: any[]) { localStorage.setItem('da_reservaciones', JSON.stringify(lista)); }
  guardarResenas(lista: any[])       { localStorage.setItem('da_resenas', JSON.stringify(lista)); }
  guardarNotaCliente(email: string, nota: string) {
    const notas = this.getNotasClientes();
    notas[email] = nota;
    localStorage.setItem('da_notas_cli', JSON.stringify(notas));
  }
  toggleBloqueo(email: string) {
    const lista = this.getBloqueados();
    const idx   = lista.indexOf(email);
    if (idx === -1) lista.push(email);
    else lista.splice(idx, 1);
    localStorage.setItem('da_bloqueados', JSON.stringify(lista));
  }
  actualizarEstadoRes(id: string, estado: string) {
    const lista = this.getReservaciones();
    const idx   = lista.findIndex((r: any) => r.id === id);
    if (idx !== -1) { lista[idx].estado = estado; lista[idx].actualizadoEn = Date.now(); }
    this.guardarReservaciones(lista);
  }

  /* ── Utilidades ── */
  escHtml(str: any) {
    return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  setText(id: string, val: any) {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  }
  capitalizar(str: string) { return str.charAt(0).toUpperCase() + str.slice(1); }
  formatFecha(fechaStr: string) {
    if (!fechaStr) return '—';
    try {
      const DIAS = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
      const p = fechaStr.split('-');
      const d = new Date(Number(p[0]), Number(p[1])-1, Number(p[2]));
      return `${DIAS[d.getDay()]} ${p[2]}/${p[1]}/${p[0].slice(2)}`;
    } catch { return fechaStr; }
  }
  formatFechaLarga(fechaStr: string) {
    if (!fechaStr) return '—';
    try {
      const DIAS  = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
      const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
      const p = fechaStr.split('-');
      const d = new Date(Number(p[0]), Number(p[1])-1, Number(p[2]));
      return `${DIAS[d.getDay()]} ${p[2]} de ${MESES[d.getMonth()]} de ${p[0]}`;
    } catch { return fechaStr; }
  }
  formatTs(ts: number) {
    if (!ts) return '—';
    const MESES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
    const d = new Date(ts);
    return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()} · ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  }
renderStarsHTML(n: number) {
  let html = '<span style="display:inline-flex;gap:2px">';
  for (let i = 1; i <= 5; i++) {
    html += `<span style="color:${i <= n ? 'hsl(38,61%,73%)' : 'hsla(0,0%,15%,1)'};display:inline">★</span>`;
  }
  html += '</span>';
  return html;
}
  estadoBadgeHTML(estado: string) {
    const iconos: any = { pendiente: 'time-outline', confirmada: 'checkmark-circle-outline', cancelada: 'close-circle-outline' };
    return `<span class="status-badge status-${estado}"><ion-icon name="${iconos[estado] || 'ellipse-outline'}"></ion-icon>${this.capitalizar(estado)}</span>`;
  }
  hoy() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
  esMismoDia(ts: number) {
    const d  = new Date(ts);
    const hd = this.hoy().split('-');
    return d.getFullYear() === Number(hd[0]) && d.getMonth()+1 === Number(hd[1]) && d.getDate() === Number(hd[2]);
  }

  /* ── Fecha en header ── */
  mostrarFecha() {
    const el = document.getElementById('panelDate');
    if (!el) return;
    const d = new Date();
    const DIAS  = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
    const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    el.textContent = `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
  }

  /* ── Sidebar ── */
  iniciarSidebar() {
    const sidebar        = document.getElementById('adminSidebar')!;
    const sidebarToggle  = document.getElementById('sidebarToggle')!;
    const sidebarOverlay = document.getElementById('sidebarOverlay')!;
    const adminMain      = document.getElementById('adminMain')!;

    sidebarToggle.addEventListener('click', () => {
      if (window.innerWidth > 900) {
        sidebar.classList.toggle('closed');
        adminMain.classList.toggle('expanded');
      } else {
        if (sidebar.classList.contains('open')) {
          sidebar.classList.remove('open');
          sidebarOverlay.classList.remove('active');
        } else {
          sidebar.classList.add('open');
          sidebarOverlay.classList.add('active');
        }
      }
    });

    sidebarOverlay.addEventListener('click', () => {
      sidebar.classList.remove('open');
      sidebarOverlay.classList.remove('active');
    });

    if (window.innerWidth <= 900) sidebar.classList.add('closed');
  }

  /* ── Navegación de paneles ── */
  iniciarNavPaneles() {
    document.querySelectorAll('.sidebar-nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = (btn as HTMLElement).dataset['panel']!;
        this.irAPanel(target);
        if (window.innerWidth <= 900) {
          document.getElementById('adminSidebar')!.classList.remove('open');
          document.getElementById('sidebarOverlay')!.classList.remove('active');
        }
      });
    });

    document.querySelectorAll('.dash-link').forEach(btn => {
      btn.addEventListener('click', () => {
        this.irAPanel((btn as HTMLElement).dataset['goto']!);
      });
    });

    document.getElementById('btnRefresh')?.addEventListener('click', () => {
      this.renderDashboard();
      this.toast('Dashboard actualizado', 'success');
    });
    document.getElementById('btnRefreshRes')?.addEventListener('click', () => {
      this.renderReservaciones();
      this.toast('Reservaciones actualizadas', 'success');
    });
    document.getElementById('btnRefreshCli')?.addEventListener('click', () => {
      this.renderClientes();
      this.toast('Clientes actualizados', 'success');
    });

    document.getElementById('headerLogout')?.addEventListener('click', () => {
      this.mostrarConfirm('¿Cerrar sesión del panel?', 'Serás redirigido a reservaciones.', () => {
        localStorage.removeItem('da_sesion');
        window.location.href = '/reservaciones';
      });
    });
  }

  irAPanel(nombre: string) {
    document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.sidebar-nav-item').forEach(b => {
      b.classList.toggle('active', (b as HTMLElement).dataset['panel'] === nombre);
    });
    const panel = document.getElementById('panel' + this.capitalizar(nombre));
    if (panel) panel.classList.add('active');
    this.renderPanel(nombre);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  renderPanel(nombre: string) {
    if (nombre === 'dashboard')     this.renderDashboard();
    if (nombre === 'reservaciones') this.renderReservaciones();
    if (nombre === 'clientes')      this.renderClientes();
    if (nombre === 'resenas')       this.renderResenas();
    if (nombre === 'estadisticas')  this.renderEstadisticas();
  }

  /* ── Dashboard ── */
  renderDashboard() {
    const res = this.getReservaciones();
    const cli = this.getClientes();
    const rev = this.getResenas();

    const pendientes  = res.filter((r: any) => r.estado === 'pendiente').length;
    const confirmadas = res.filter((r: any) => r.estado === 'confirmada').length;
    const canceladas  = res.filter((r: any) => r.estado === 'cancelada').length;
    const avgRev      = rev.length ? (rev.reduce((a: number, r: any) => a + r.estrellas, 0) / rev.length).toFixed(1) : '—';
    const nuevosHoy   = res.filter((r: any) => r.creadoEn && this.esMismoDia(r.creadoEn)).length;

    this.setText('mTotalRes',    res.length);
    this.setText('mPendientes',  pendientes);
    this.setText('mConfirmadas', confirmadas);
    this.setText('mCanceladas',  canceladas);
    this.setText('mClientes',    cli.length);
    this.setText('mPromedio',    avgRev !== '—' ? avgRev + ' ★' : '—');
    this.setText('mResenas',     rev.length);
    this.setText('mNuevosHoy',   nuevosHoy);
    this.setText('badgePendientes', pendientes);
    this.setText('badgeClientes',   cli.length);
    this.setText('badgeResenas',    rev.length);

    // Reservaciones recientes
    const dashRes = document.getElementById('dashResRecientes');
    if (dashRes) {
      const recientes = [...res].sort((a: any, b: any) => (b.creadoEn||0) - (a.creadoEn||0)).slice(0, 6);
      if (!recientes.length) {
        dashRes.innerHTML = '<p style="padding:20px;color:var(--quick-silver);font-size:1.3rem;text-align:center">Sin reservaciones aún</p>';
      } else {
        dashRes.innerHTML = recientes.map((r: any) =>
          `<div class="dash-res-item" data-id="${this.escHtml(r.id)}">
            <span class="dash-res-folio">${this.escHtml(r.id)}</span>
            <div class="dash-res-info">
              <span class="dash-res-name">${this.escHtml(r.nombre)}</span>
              <span class="dash-res-date">${this.formatFecha(r.fecha)} · ${this.escHtml(r.hora||'')}</span>
            </div>
            ${this.estadoBadgeHTML(r.estado)}
          </div>`).join('');

        dashRes.querySelectorAll('.dash-res-item').forEach(el => {
          el.addEventListener('click', () => {
            const r = this.getReservaciones().find((x: any) => x.id === (el as HTMLElement).dataset['id']);
            if (r) this.abrirDetalle(r);
          });
        });
      }
    }

    // Últimas reseñas
    const dashRevEl = document.getElementById('dashResenas');
    if (dashRevEl) {
      const ultRevs = rev.slice(0, 5);
      if (!ultRevs.length) {
        dashRevEl.innerHTML = '<p style="padding:20px;color:var(--quick-silver);font-size:1.3rem;text-align:center">Sin reseñas aún</p>';
      } else {
        dashRevEl.innerHTML = ultRevs.map((r: any) =>
          `<div class="dash-review-item">
            <div class="dash-review-avatar">${this.escHtml(r.autor.charAt(0).toUpperCase())}</div>
            <div class="dash-review-body">
              <span class="dash-review-name">${this.escHtml(r.autor)}</span>
              <span class="dash-review-plato">${this.escHtml(r.plato)}</span>
              <span class="dash-review-stars">${this.renderStarsHTML(r.estrellas)}</span>
            </div>
          </div>`).join('');
      }
    }

    // Distribución
    const donutEl = document.getElementById('donutSection');
    if (donutEl && res.length) {
      const items = [
        { label: 'Pendientes',  val: pendientes,  color: 'var(--color-orange)' },
        { label: 'Confirmadas', val: confirmadas, color: 'var(--color-green)' },
        { label: 'Canceladas',  val: canceladas,  color: 'var(--color-red)' }
      ];
      donutEl.innerHTML = `<div class="donut-bars">${items.map(item => {
        const pct = Math.round((item.val / res.length) * 100);
        return `<div class="donut-bar-row">
          <span class="donut-bar-label">${item.label}</span>
          <div class="donut-bar-track"><div class="donut-bar-fill" style="width:${pct}%;background:${item.color}"></div></div>
          <span class="donut-bar-pct">${pct}%</span>
          <span class="donut-bar-count">(${item.val})</span>
        </div>`;
      }).join('')}</div>`;
    } else if (donutEl) {
      donutEl.innerHTML = '<p style="color:var(--quick-silver);font-size:1.3rem;padding:16px 0">Sin datos aún</p>';
    }
  }

  /* ── Reservaciones ── */
  renderReservaciones() {
    const todas = this.getReservaciones();
    const fil = todas
      .filter((r: any) => this.filtroRes === 'all' || r.estado === this.filtroRes)
      .filter((r: any) => {
        if (!this.busquedaRes) return true;
        const q = this.busquedaRes.toLowerCase();
        return (r.nombre||'').toLowerCase().includes(q) || (r.id||'').toLowerCase().includes(q) || (r.telefono||'').includes(q);
      })
      .sort((a: any, b: any) => (b.creadoEn||0) - (a.creadoEn||0));

    const tbody = document.getElementById('tbodyReservaciones')!;
    const empty = document.getElementById('emptyReservaciones')!;
    const count = document.getElementById('tableResCount');

    if (!fil.length) {
      tbody.innerHTML = '';
      empty.style.display = 'flex';
      if (count) count.textContent = 'Sin resultados';
      return;
    }
    empty.style.display = 'none';

    tbody.innerHTML = fil.map((r: any) => {
      let acciones = '';
      if (r.estado === 'pendiente') {
        acciones += `<button class="td-btn td-btn--confirm" data-id="${this.escHtml(r.id)}"><ion-icon name="checkmark-outline"></ion-icon> Confirmar</button>`;
        acciones += `<button class="td-btn td-btn--reject" data-id="${this.escHtml(r.id)}"><ion-icon name="close-outline"></ion-icon> Rechazar</button>`;
      }
      acciones += `<button class="td-btn td-btn--view" data-id="${this.escHtml(r.id)}"><ion-icon name="eye-outline"></ion-icon></button>`;
      return `<tr>
        <td><span class="td-folio">${this.escHtml(r.id)}</span></td>
        <td><span class="td-name">${this.escHtml(r.nombre)}</span><br><span class="td-muted">${this.escHtml(r.telefono||'')}</span></td>
        <td>${this.formatFecha(r.fecha)}</td>
        <td>${this.escHtml(r.hora||'—')}</td>
        <td class="td-num">${this.escHtml(r.personas||'—')}<span class="td-unit"> pers.</span></td>
        <td>${this.estadoBadgeHTML(r.estado)}</td>
        <td><div class="td-actions">${acciones}</div></td>
      </tr>`;
    }).join('');

    if (count) count.textContent = `${fil.length} resultado${fil.length !== 1 ? 's' : ''}`;

    tbody.querySelectorAll('.td-btn--view').forEach(btn => {
      btn.addEventListener('click', () => {
        const r = this.getReservaciones().find((x: any) => x.id === (btn as HTMLElement).dataset['id']);
        if (r) this.abrirDetalle(r);
      });
    });
    tbody.querySelectorAll('.td-btn--confirm').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).dataset['id']!;
        this.mostrarConfirm('Confirmar reservación', `¿Confirmar la reservación ${id}?`, () => {
          this.actualizarEstadoRes(id, 'confirmada');
          this.renderReservaciones(); this.renderDashboard();
          this.toast('Reservación confirmada: ' + id, 'success');
        });
      });
    });
    tbody.querySelectorAll('.td-btn--reject').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).dataset['id']!;
        this.mostrarConfirm('Rechazar reservación', `¿Rechazar la reservación ${id}?`, () => {
          this.actualizarEstadoRes(id, 'cancelada');
          this.renderReservaciones(); this.renderDashboard();
          this.toast('Reservación rechazada: ' + id, 'warning');
        });
      });
    });
  }

  /* ── Clientes ── */
  renderClientes() {
    const clientes   = this.getClientes();
    const resAll     = this.getReservaciones();
    const revAll     = this.getResenas();
    const notas      = this.getNotasClientes();
    const bloqueados = this.getBloqueados();

    // Métricas
    const mEl = document.getElementById('clientesMetrics');
    if (mEl) {
      const conRes = clientes.filter((c: any) => resAll.some((r: any) => r.email === c.email)).length;
      const conRev = clientes.filter((c: any) => revAll.some((r: any) => r.email === c.email)).length;
      mEl.innerHTML = [
        { icon:'people-outline',   label:'Total clientes',    val:clientes.length,    cls:'metric-card--blue' },
        { icon:'calendar-outline', label:'Con reservaciones', val:conRes,             cls:'metric-card--gold' },
        { icon:'star-outline',     label:'Con reseñas',       val:conRev,             cls:'metric-card--purple' },
        { icon:'ban-outline',      label:'Bloqueados',        val:bloqueados.length,  cls:'metric-card--red' }
      ].map(m => `<div class="metric-card ${m.cls}">
        <div class="metric-icon"><ion-icon name="${m.icon}"></ion-icon></div>
        <div class="metric-body">
          <span class="metric-label">${m.label}</span>
          <span class="metric-value">${m.val}</span>
        </div></div>`).join('');
    }

    const filtrados = clientes
      .filter((c: any) => {
        if (this.filtroCli === 'activos')     return resAll.some((r: any) => r.email === c.email);
        if (this.filtroCli === 'resenadores') return revAll.some((r: any) => r.email === c.email);
        if (this.filtroCli === 'inactivos')   return !resAll.some((r: any) => r.email === c.email);
        return true;
      })
      .filter((c: any) => {
        if (!this.busquedaCli) return true;
        const q = this.busquedaCli.toLowerCase();
        return (c.nombre||'').toLowerCase().includes(q) || (c.email||'').toLowerCase().includes(q);
      });

    const tbody = document.getElementById('tbodyClientes')!;
    const empty = document.getElementById('emptyClientes')!;
    const count = document.getElementById('tableClientesCount');

    if (!filtrados.length) {
      tbody.innerHTML = ''; empty.style.display = 'flex';
      if (count) count.textContent = 'Sin resultados'; return;
    }
    empty.style.display = 'none';

    tbody.innerHTML = filtrados.map((c: any) => {
      const inicial     = (c.nombre||'?').charAt(0).toUpperCase();
      const numRes      = resAll.filter((r: any) => r.email === c.email).length;
      const numRevs     = revAll.filter((r: any) => r.email === c.email).length;
      const esBloqueado = bloqueados.includes(c.email);
      const tieneNota   = !!(notas[c.email] && notas[c.email].trim());
      const misRes      = resAll.filter((r: any) => r.email === c.email);
      const ultima      = misRes.length ? this.formatTs(Math.max(...misRes.map((r: any) => r.creadoEn||0))) : '—';

      const estadoBadge = esBloqueado
        ? `<span class="client-status-badge badge-bloqueado"><ion-icon name="ban-outline"></ion-icon> Bloqueado</span>`
        : `<span class="client-status-badge badge-activo"><ion-icon name="checkmark-circle-outline"></ion-icon> Activo</span>`;

      return `<tr class="${esBloqueado ? 'row-bloqueado' : ''}">
        <td><div class="client-avatar">${inicial}</div></td>
        <td>
          <span class="td-name">${this.escHtml(c.nombre)}</span>
          <span class="td-email">${this.escHtml(c.email)}</span>
          ${tieneNota ? `<span class="td-nota-badge"><ion-icon name="document-text-outline"></ion-icon> Nota</span>` : ''}
        </td>
        <td><span class="${numRes ? 'td-num' : 'td-zero'}">${numRes} <span class="td-unit">res.</span></span></td>
        <td><span class="${numRevs ? 'td-num' : 'td-zero'}">${numRevs} <span class="td-unit">reseñas</span></span></td>
        <td class="td-muted">${ultima}</td>
        <td>${estadoBadge}</td>
        <td><div class="td-actions">
          <button class="td-btn td-btn--view cli-btn-ver" data-email="${this.escHtml(c.email)}"><ion-icon name="person-outline"></ion-icon> Perfil</button>
          <button class="td-btn cli-btn-nota" data-email="${this.escHtml(c.email)}" data-nombre="${this.escHtml(c.nombre)}"><ion-icon name="create-outline"></ion-icon> Nota</button>
          <button class="td-btn ${esBloqueado ? 'cli-btn-desbloquear td-btn--confirm' : 'cli-btn-bloquear td-btn--reject'}" data-email="${this.escHtml(c.email)}" data-nombre="${this.escHtml(c.nombre)}">
            <ion-icon name="${esBloqueado ? 'checkmark-outline' : 'ban-outline'}"></ion-icon> ${esBloqueado ? 'Desbloquear' : 'Bloquear'}
          </button>
          <button class="td-btn td-btn--delete cli-btn-eliminar" data-email="${this.escHtml(c.email)}" data-nombre="${this.escHtml(c.nombre)}"><ion-icon name="trash-outline"></ion-icon></button>
        </div></td>
      </tr>`;
    }).join('');

    if (count) count.textContent = `${filtrados.length} cliente${filtrados.length !== 1 ? 's' : ''}`;

    tbody.querySelectorAll('.cli-btn-ver').forEach(btn => {
      btn.addEventListener('click', () => {
        const cl = clientes.find((c: any) => c.email === (btn as HTMLElement).dataset['email']);
        if (cl) this.abrirPerfilCliente(cl);
      });
    });
    tbody.querySelectorAll('.cli-btn-nota').forEach(btn => {
      btn.addEventListener('click', () => {
        this.abrirNotaCliente((btn as HTMLElement).dataset['email']!, (btn as HTMLElement).dataset['nombre']!);
      });
    });
    tbody.querySelectorAll('.cli-btn-bloquear').forEach(btn => {
      btn.addEventListener('click', () => {
        const { email, nombre } = (btn as HTMLElement).dataset as any;
        this.mostrarConfirm('Bloquear cliente', `Bloquear a ${nombre}. No podrá iniciar sesión ni reservar.`, () => {
          this.toggleBloqueo(email); this.renderClientes();
          this.toast(nombre + ' bloqueado', 'warning');
        });
      });
    });
    tbody.querySelectorAll('.cli-btn-desbloquear').forEach(btn => {
      btn.addEventListener('click', () => {
        const { email, nombre } = (btn as HTMLElement).dataset as any;
        this.toggleBloqueo(email); this.renderClientes();
        this.toast(nombre + ' desbloqueado', 'success');
      });
    });
    tbody.querySelectorAll('.cli-btn-eliminar').forEach(btn => {
      btn.addEventListener('click', () => {
        const { email, nombre } = (btn as HTMLElement).dataset as any;
        this.mostrarConfirm('Eliminar cliente', `Eliminar a ${nombre}. Irreversible.`, () => {
          localStorage.setItem('da_usuarios', JSON.stringify(this.getClientes().filter((c: any) => c.email !== email)));
          this.guardarReservaciones(this.getReservaciones().filter((r: any) => r.email !== email));
          this.guardarResenas(this.getResenas().filter((r: any) => r.email !== email));
          this.renderClientes(); this.renderDashboard();
          this.toast('Cliente ' + nombre + ' eliminado', 'warning');
        });
      });
    });
  }

  /* ── Reseñas ── */
  renderResenas() {
    const todas = this.getResenas();
    const total = todas.length;
    const avgRev = total ? (todas.reduce((a: number, r: any) => a + r.estrellas, 0) / total).toFixed(1) : 0;

    const summaryEl = document.getElementById('reviewsAdminSummary');
    if (summaryEl) {
      summaryEl.innerHTML = [
        { icon:'star-outline',        label:'Total reseñas', val:total },
        { icon:'trending-up-outline', label:'Promedio',      val:total ? avgRev + ' ★' : '—' },
        { icon:'thumbs-up-outline',   label:'5 estrellas',   val:todas.filter((r: any) => r.estrellas === 5).length },
        { icon:'thumbs-down-outline', label:'1–2 estrellas', val:todas.filter((r: any) => r.estrellas <= 2).length }
      ].map(chip => `<div class="rev-summary-chip">
        <ion-icon name="${chip.icon}"></ion-icon>
        <div><span class="rev-chip-label">${chip.label}</span><span class="rev-chip-val">${chip.val}</span></div>
      </div>`).join('');
    }

    const fil = todas
      .filter((r: any) => {
        if (this.filtroRevs === 'all') return true;
        if (this.filtroRevs === '1-2') return r.estrellas <= 2;
        return r.estrellas === parseInt(this.filtroRevs);
      })
      .filter((r: any) => {
        if (!this.busquedaRevs) return true;
        const q = this.busquedaRevs.toLowerCase();
        return (r.plato||'').toLowerCase().includes(q) || (r.autor||'').toLowerCase().includes(q);
      });

    const listEl  = document.getElementById('reviewsAdminList')!;
    const emptyEl = document.getElementById('emptyResenas')!;
    const count   = document.getElementById('tableResenasCount');

    if (!fil.length) {
      listEl.innerHTML = ''; emptyEl.style.display = 'flex';
      if (count) count.textContent = 'Sin resultados'; return;
    }
    emptyEl.style.display = 'none';

    listEl.innerHTML = fil.map((r: any) => `
      <div class="rev-admin-card" data-stars="${r.estrellas}">
        <div class="rev-admin-avatar">${this.escHtml(r.autor.charAt(0).toUpperCase())}</div>
        <div class="rev-admin-body">
          <div class="rev-admin-top">
            <div>
              <span class="rev-admin-name">${this.escHtml(r.autor)}</span>
              <span class="rev-admin-email">${this.escHtml(r.email||'')}</span>
              <span class="rev-admin-plato">${this.escHtml(r.plato)}</span>
            </div>
            <div class="rev-admin-meta">
              <span class="rev-admin-stars">${this.renderStarsHTML(r.estrellas)}</span>
            </div>
          </div>
          ${r.comentario ? `<p class="rev-admin-comment">"${this.escHtml(r.comentario)}"</p>` : ''}
          <div class="rev-admin-actions">
            <button class="td-btn td-btn--delete" data-id="${this.escHtml(r.id)}">
              <ion-icon name="trash-outline"></ion-icon> Eliminar
            </button>
          </div>
        </div>
      </div>`).join('');

    if (count) count.textContent = `${fil.length} reseña${fil.length !== 1 ? 's' : ''}`;

    listEl.querySelectorAll('.td-btn--delete').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).dataset['id']!;
        this.mostrarConfirm('Eliminar reseña', '¿Eliminar esta reseña? Irreversible.', () => {
          this.guardarResenas(this.getResenas().filter((r: any) => r.id !== id));
          this.renderResenas(); this.renderDashboard();
          this.toast('Reseña eliminada', 'warning');
        });
      });
    });
  }

  /* ── Estadísticas ── */
  renderEstadisticas() {
    const res = this.getReservaciones();
    const rev = this.getResenas();
    const cli = this.getClientes();

    // Días de la semana
    const DIAS_ES = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
    const countDias = [0,0,0,0,0,0,0];
    res.forEach((r: any) => {
      if (!r.fecha) return;
      const p = r.fecha.split('-');
      countDias[new Date(Number(p[0]), Number(p[1])-1, Number(p[2])).getDay()]++;
    });
    const maxDias = Math.max(...countDias) || 1;
    const chartDias = document.getElementById('chartDias');
    if (chartDias) {
      chartDias.innerHTML = countDias.map((v, i) =>
        `<div class="bc-row">
          <span class="bc-label">${DIAS_ES[i]}</span>
          <div class="bc-track"><div class="bc-fill" style="width:${Math.round((v/maxDias)*100)}%"></div></div>
          <span class="bc-val">${v}</span>
        </div>`).join('');
    }

    // Por hora
    const conteoHoras: any = {};
    res.forEach((r: any) => { if (!r.hora) return; const h = r.hora.split(':')[0]+':00'; conteoHoras[h] = (conteoHoras[h]||0)+1; });
    const horasOrdenadas = Object.keys(conteoHoras).sort();
    const maxHora = Math.max(...Object.values(conteoHoras) as number[]) || 1;
    const chartHoras = document.getElementById('chartHoras');
    if (chartHoras) {
      chartHoras.innerHTML = horasOrdenadas.length
        ? horasOrdenadas.map(h => `<div class="bc-row"><span class="bc-label bc-label--sm">${h}</span><div class="bc-track"><div class="bc-fill" style="width:${Math.round((conteoHoras[h]/maxHora)*100)}%"></div></div><span class="bc-val">${conteoHoras[h]}</span></div>`).join('')
        : '<p style="color:var(--quick-silver);font-size:1.3rem">Sin datos aún</p>';
    }

    // Platillos más reseñados
    const conteoPlatos: any = {};
    rev.forEach((r: any) => { conteoPlatos[r.plato] = (conteoPlatos[r.plato]||0)+1; });
    const platosOrdenados = Object.keys(conteoPlatos).sort((a,b) => conteoPlatos[b]-conteoPlatos[a]).slice(0,7);
    const chartPlatos = document.getElementById('chartPlatos');
    if (chartPlatos) {
      chartPlatos.innerHTML = platosOrdenados.length
        ? platosOrdenados.map((p, i) => `<div class="rank-item"><span class="rank-pos rank-pos--${i+1}">${i+1}</span><div class="rank-info"><span class="rank-name">${this.escHtml(p)}</span><span class="rank-sub">${conteoPlatos[p]} reseñas</span></div><span class="rank-val">${conteoPlatos[p]}</span></div>`).join('')
        : '<p style="color:var(--quick-silver);font-size:1.3rem">Sin reseñas aún</p>';
    }

    // Distribución calificaciones
    const chartRatings = document.getElementById('chartRatings');
    if (chartRatings) {
      let html = '';
      for (let s = 5; s >= 1; s--) {
        const cnt = rev.filter((r: any) => r.estrellas === s).length;
        const pct = rev.length ? Math.round((cnt/rev.length)*100) : 0;
        html += `<div class="rd-row"><span class="rd-star">${s} ★</span><div class="rd-track"><div class="rd-fill" style="width:${pct}%"></div></div><span class="rd-count">${cnt}</span></div>`;
      }
      chartRatings.innerHTML = html || '<p style="color:var(--quick-silver);font-size:1.3rem">Sin reseñas aún</p>';
    }

    // Por personas
    const conteoPers: any = {};
    res.forEach((r: any) => { const p = r.personas||'N/A'; conteoPers[p] = (conteoPers[p]||0)+1; });
    const persOrden = Object.keys(conteoPers).sort((a,b) => (parseInt(a)||99)-(parseInt(b)||99));
    const maxPers = Math.max(...Object.values(conteoPers) as number[]) || 1;
    const chartPers = document.getElementById('chartPersonas');
    if (chartPers) {
      chartPers.innerHTML = persOrden.length
        ? persOrden.map(p => `<div class="bc-row"><span class="bc-label bc-label--sm">${this.escHtml(p)} per.</span><div class="bc-track"><div class="bc-fill" style="width:${Math.round((conteoPers[p]/maxPers)*100)}%"></div></div><span class="bc-val">${conteoPers[p]}</span></div>`).join('')
        : '<p style="color:var(--quick-silver);font-size:1.3rem">Sin datos aún</p>';
    }

    // Top clientes
    const actClientes: any = {};
    res.forEach((r: any) => { if (!r.email) return; actClientes[r.email] = (actClientes[r.email]||0)+1; });
    const topCli = Object.keys(actClientes).sort((a,b) => actClientes[b]-actClientes[a]).slice(0,5);
    const chartTC = document.getElementById('chartTopClientes');
    if (chartTC) {
      chartTC.innerHTML = topCli.length
        ? topCli.map((email, i) => {
            const c = cli.find((x: any) => x.email === email);
            return `<div class="rank-item"><span class="rank-pos rank-pos--${i+1}">${i+1}</span><div class="rank-info"><span class="rank-name">${this.escHtml(c ? c.nombre : email)}</span><span class="rank-sub">${actClientes[email]} reservaciones</span></div><span class="rank-val">${actClientes[email]}</span></div>`;
          }).join('')
        : '<p style="color:var(--quick-silver);font-size:1.3rem">Sin datos aún</p>';
    }
  }

  /* ── Modal detalle reservación ── */
  abrirDetalle(r: any) {
    const body   = document.getElementById('detailBody')!;
    const footer = document.getElementById('detailFooter')!;

    body.innerHTML = `
      <div class="detail-section"><span class="detail-label">Folio</span><span class="detail-folio">${this.escHtml(r.id)}</span></div>
      <div class="detail-section detail-grid">
        <div><span class="detail-label">Estado</span><div style="margin-top:4px">${this.estadoBadgeHTML(r.estado)}</div></div>
        <div><span class="detail-label">Registrada</span><span class="detail-value">${this.formatTs(r.creadoEn)}</span></div>
      </div>
      <div class="detail-section detail-grid">
        <div><span class="detail-label">Nombre</span><span class="detail-value">${this.escHtml(r.nombre)}</span></div>
        <div><span class="detail-label">Teléfono</span><span class="detail-value">${this.escHtml(r.telefono||'—')}</span></div>
      </div>
      <div class="detail-section detail-grid">
        <div><span class="detail-label">Fecha</span><span class="detail-value">${this.formatFechaLarga(r.fecha)}</span></div>
        <div><span class="detail-label">Hora</span><span class="detail-value">${this.escHtml(r.hora||'—')} hrs</span></div>
      </div>
      <div class="detail-section detail-grid">
        <div><span class="detail-label">Personas</span><span class="detail-value">${this.escHtml(r.personas||'—')}</span></div>
        <div><span class="detail-label">Correo</span><span class="detail-value" style="font-size:1.3rem;word-break:break-all">${this.escHtml(r.email||'—')}</span></div>
      </div>
      ${r.mensaje ? `<div class="detail-section"><span class="detail-label">Nota del cliente</span><span class="detail-value" style="font-style:italic;color:var(--quick-silver)">"${this.escHtml(r.mensaje)}"</span></div>` : ''}`;

    let footerHTML = `<button class="admin-btn admin-btn--secondary" id="detailCerrar">Cerrar</button>`;
    if (r.estado === 'pendiente') {
      footerHTML += `<button class="admin-btn admin-btn--success" id="detailConfirmar" data-id="${this.escHtml(r.id)}"><ion-icon name="checkmark-outline"></ion-icon> Confirmar</button>`;
      footerHTML += `<button class="admin-btn admin-btn--danger" id="detailRechazar" data-id="${this.escHtml(r.id)}"><ion-icon name="close-outline"></ion-icon> Rechazar</button>`;
    }
    footer.innerHTML = footerHTML;

    footer.querySelector('#detailCerrar')?.addEventListener('click', () => this.cerrarDetalle());
    footer.querySelector('#detailConfirmar')?.addEventListener('click', (e) => {
      const id = (e.currentTarget as HTMLElement).dataset['id']!;
      this.actualizarEstadoRes(id, 'confirmada');
      this.cerrarDetalle(); this.renderReservaciones(); this.renderDashboard();
      this.toast('Reservación confirmada: ' + id, 'success');
    });
    footer.querySelector('#detailRechazar')?.addEventListener('click', (e) => {
      const id = (e.currentTarget as HTMLElement).dataset['id']!;
      this.actualizarEstadoRes(id, 'cancelada');
      this.cerrarDetalle(); this.renderReservaciones(); this.renderDashboard();
      this.toast('Reservación rechazada: ' + id, 'warning');
    });

    document.getElementById('detailOverlay')!.classList.add('active');
  }

  cerrarDetalle() { document.getElementById('detailOverlay')!.classList.remove('active'); }

  /* ── Modal perfil cliente ── */
  abrirPerfilCliente(c: any) {
    const resC   = this.getReservaciones().filter((r: any) => r.email === c.email);
    const revC   = this.getResenas().filter((r: any) => r.email === c.email);
    const notas  = this.getNotasClientes();
    const bloq   = this.getBloqueados().includes(c.email);
    const avgStr = revC.length ? (revC.reduce((a: number, r: any) => a + r.estrellas, 0) / revC.length).toFixed(1) + ' ★' : '—';

    document.getElementById('clienteModalTitle')!.textContent = 'Perfil — ' + c.nombre;
    document.getElementById('clienteModalBody')!.innerHTML = `
      <div class="perfil-header">
        <div class="perfil-avatar">${c.nombre.charAt(0).toUpperCase()}</div>
        <div class="perfil-info">
          <h3 class="perfil-nombre">${this.escHtml(c.nombre)}</h3>
          <span class="perfil-email">${this.escHtml(c.email)}</span>
          <div style="margin-top:8px">${bloq
            ? '<span class="client-status-badge badge-bloqueado"><ion-icon name="ban-outline"></ion-icon> Bloqueado</span>'
            : '<span class="client-status-badge badge-activo"><ion-icon name="checkmark-circle-outline"></ion-icon> Activo</span>'}</div>
        </div>
      </div>
      <div class="perfil-stats">
        <div class="perfil-stat"><span class="perfil-stat-val">${resC.length}</span><span class="perfil-stat-label">Reservaciones</span></div>
        <div class="perfil-stat"><span class="perfil-stat-val">${revC.length}</span><span class="perfil-stat-label">Reseñas</span></div>
        <div class="perfil-stat"><span class="perfil-stat-val">${avgStr}</span><span class="perfil-stat-label">Promedio</span></div>
        <div class="perfil-stat"><span class="perfil-stat-val">${resC.filter((r: any) => r.estado === 'cancelada').length}</span><span class="perfil-stat-label">Cancelaciones</span></div>
      </div>
      <div class="perfil-section">
        <h4 class="perfil-section-title"><ion-icon name="document-text-outline"></ion-icon> Nota interna</h4>
        ${notas[c.email] ? `<p class="perfil-nota-texto">"${this.escHtml(notas[c.email])}"</p>` : '<p style="color:var(--davys-grey);font-size:1.3rem;font-style:italic">Sin notas.</p>'}
      </div>
      <div class="perfil-section">
        <h4 class="perfil-section-title"><ion-icon name="calendar-outline"></ion-icon> Historial de reservaciones</h4>
        ${resC.length ? `<div class="perfil-res-list">${resC.sort((a: any,b: any) => (b.creadoEn||0)-(a.creadoEn||0)).map((r: any) => `
          <div class="perfil-res-item">
            <div>
              <span class="perfil-res-folio">${this.escHtml(r.id)}</span>
              <span class="perfil-res-fecha">${this.formatFechaLarga(r.fecha)} · ${this.escHtml(r.hora||'')} · ${this.escHtml(r.personas||'')} pers.</span>
            </div>
            ${this.estadoBadgeHTML(r.estado)}
          </div>`).join('')}</div>` : '<p style="color:var(--davys-grey);font-size:1.3rem">Sin reservaciones</p>'}
      </div>`;

    document.getElementById('clienteOverlay')!.classList.add('active');
  }

  /* ── Nota interna ── */
  abrirNotaCliente(email: string, nombre: string) {
    this.notaEmailAct = email;
    const notas = this.getNotasClientes();
    document.getElementById('notaTitle')!.textContent    = 'Nota — ' + nombre;
    document.getElementById('notaSubtitle')!.textContent = `Nota interna para ${nombre} (${email})`;
    (document.getElementById('notaTextarea') as HTMLTextAreaElement).value = notas[email] || '';
    document.getElementById('notaOverlay')!.classList.add('active');
  }

  /* ── Modales genéricos ── */
  iniciarModales() {
    // Detalle
    document.getElementById('detailClose')?.addEventListener('click', () => this.cerrarDetalle());
    document.getElementById('detailOverlay')?.addEventListener('click', (e) => { if (e.target === document.getElementById('detailOverlay')) this.cerrarDetalle(); });

    // Confirmar
    document.getElementById('confirmClose')?.addEventListener('click', () => this.cerrarConfirm());
    document.getElementById('confirmNo')?.addEventListener('click', () => this.cerrarConfirm());
    document.getElementById('confirmSi')?.addEventListener('click', () => {
      if (this.confirmCallback) this.confirmCallback();
      this.cerrarConfirm();
    });
    document.getElementById('confirmOverlay')?.addEventListener('click', (e) => { if (e.target === document.getElementById('confirmOverlay')) this.cerrarConfirm(); });

    // Cliente
    document.getElementById('clienteClose')?.addEventListener('click', () => { document.getElementById('clienteOverlay')!.classList.remove('active'); });
    document.getElementById('clienteCerrar')?.addEventListener('click', () => { document.getElementById('clienteOverlay')!.classList.remove('active'); });
    document.getElementById('clienteOverlay')?.addEventListener('click', (e) => { if (e.target === document.getElementById('clienteOverlay')) document.getElementById('clienteOverlay')!.classList.remove('active'); });

    // Nota
    document.getElementById('notaClose')?.addEventListener('click',    () => { document.getElementById('notaOverlay')!.classList.remove('active'); });
    document.getElementById('notaCancelar')?.addEventListener('click', () => { document.getElementById('notaOverlay')!.classList.remove('active'); });
    document.getElementById('notaGuardar')?.addEventListener('click',  () => {
      if (!this.notaEmailAct) return;
      this.guardarNotaCliente(this.notaEmailAct, (document.getElementById('notaTextarea') as HTMLTextAreaElement).value.trim());
      document.getElementById('notaOverlay')!.classList.remove('active');
      this.renderClientes();
      this.toast('Nota guardada', 'success');
    });
    document.getElementById('notaOverlay')?.addEventListener('click', (e) => { if (e.target === document.getElementById('notaOverlay')) document.getElementById('notaOverlay')!.classList.remove('active'); });

    // Logout
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { this.cerrarDetalle(); this.cerrarConfirm(); }
    });
  }

  mostrarConfirm(titulo: string, msg: string, cb: () => void) {
    document.getElementById('confirmTitle')!.textContent = titulo;
    document.getElementById('confirmMsg')!.textContent   = msg;
    this.confirmCallback = cb;
    document.getElementById('confirmOverlay')!.classList.add('active');
  }

  cerrarConfirm() {
    document.getElementById('confirmOverlay')!.classList.remove('active');
    this.confirmCallback = null;
  }

  /* ── Filtros ── */
  iniciarFiltros() {
    document.querySelectorAll('#panelReservaciones .tfilter').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#panelReservaciones .tfilter').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.filtroRes = (btn as HTMLElement).dataset['status']!;
        this.renderReservaciones();
      });
    });
    document.getElementById('searchRes')?.addEventListener('input', (e) => {
      this.busquedaRes = (e.target as HTMLInputElement).value.trim();
      this.renderReservaciones();
    });

    document.querySelectorAll('[data-cli-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-cli-filter]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.filtroCli = (btn as HTMLElement).dataset['cliFilter']!;
        this.renderClientes();
      });
    });
    document.getElementById('searchClientes')?.addEventListener('input', (e) => {
      this.busquedaCli = (e.target as HTMLInputElement).value.trim();
      this.renderClientes();
    });

    document.querySelectorAll('#panelResenas .tfilter').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#panelResenas .tfilter').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.filtroRevs = (btn as HTMLElement).dataset['stars']!;
        this.renderResenas();
      });
    });
    document.getElementById('searchResenas')?.addEventListener('input', (e) => {
      this.busquedaRevs = (e.target as HTMLInputElement).value.trim();
      this.renderResenas();
    });
  }

  /* ── Toast ── */
  toast(msg: string, tipo = 'success') {
    const el = document.getElementById('adminToast')!;
    el.textContent = msg;
    el.className   = `admin-toast admin-toast--${tipo} show`;
    clearTimeout((el as any)._t);
    (el as any)._t = setTimeout(() => el.classList.remove('show'), 3500);
  }
}