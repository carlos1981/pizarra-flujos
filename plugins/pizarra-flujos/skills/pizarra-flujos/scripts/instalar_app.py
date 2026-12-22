#!/usr/bin/env python3
"""Instala (o actualiza) la Pizarra de flujos desde los archivos que trae esta skill.

    python3 instalar_app.py --dest "<carpeta de proyectos>" [--proyecto "Nombre"] [--abrir] [--puerto 4747]

- Copia la app en <dest>/pizarra-flujos. Si ya existe, actualiza solo los archivos de la app:
  nunca toca los proyectos (que están en carpetas hermanas), ni proyectos.json, ni apariencia.json.
- --proyecto crea la carpeta <dest>/<Nombre>/pizarra para empezar un proyecto vacío.
- En Windows crea el icono «Pizarra de flujos» en el escritorio y en el menú Inicio (--sin-icono lo evita).
- --abrir arranca el servidor y abre la pizarra, en Windows en su propia ventana (necesita Node.js 18 o posterior).
Sin dependencias: solo la biblioteca estándar de Python 3.8+.
"""
import argparse, json, os, shutil, socket, subprocess, sys, time, urllib.request, webbrowser

AQUI = os.path.dirname(os.path.abspath(__file__))
ORIGEN = os.path.normpath(os.path.join(AQUI, '..', 'assets', 'app'))
PROPIOS = {'proyectos.json', 'apariencia.json'}  # de cada instalación: no se pisan


def copiar(origen, destino):
    n = 0
    for raiz, dirs, archivos in os.walk(origen):
        rel = os.path.relpath(raiz, origen)
        dd = destino if rel == '.' else os.path.join(destino, rel)
        os.makedirs(dd, exist_ok=True)
        for a in archivos:
            if rel == '.' and a in PROPIOS:
                continue
            shutil.copy2(os.path.join(raiz, a), os.path.join(dd, a)); n += 1
    return n


def version_node():
    try:
        v = subprocess.run(['node', '-p', 'process.versions.node'], capture_output=True, text=True, timeout=15).stdout.strip()
        return int(v.split('.')[0]) if v else 0
    except Exception:
        return 0


def puerto_libre(puerto, dest):
    """Devuelve (puerto, ya_abierta). Reutiliza el servidor que ya sirva esta carpeta; si no, busca un puerto sin ocupar."""
    for p in range(puerto, puerto + 20):
        with socket.socket() as s:
            s.settimeout(1)
            if s.connect_ex(('127.0.0.1', p)) != 0:
                return p, False
        try:
            with urllib.request.urlopen(f'http://127.0.0.1:{p}/api/projects', timeout=3) as r:
                raiz = json.load(r).get('root', '')
            if os.path.normcase(os.path.abspath(raiz)) == os.path.normcase(dest):
                return p, True
        except Exception:
            pass
    return puerto, False


def crear_icono(app, puerto):
    try:
        r = subprocess.run(['cscript', '//nologo', os.path.join(app, 'crear-acceso-directo.vbs'), '/silencio', f'/puerto:{puerto}'],
                           capture_output=True, text=True, errors='replace', timeout=30)
        print(r.stdout.strip() or 'No se ha podido crear el icono del escritorio.')
    except Exception as e:
        print(f'No se ha podido crear el icono del escritorio: {e}')


def main():
    ap = argparse.ArgumentParser(description='Instala la Pizarra de flujos')
    ap.add_argument('--dest', required=True, help='carpeta donde vivirán los proyectos (la app va en <dest>/pizarra-flujos)')
    ap.add_argument('--proyecto', help='nombre de un proyecto vacío que crear junto a la app')
    ap.add_argument('--abrir', action='store_true', help='arranca el servidor al terminar')
    ap.add_argument('--puerto', type=int, default=4747)
    ap.add_argument('--sin-icono', action='store_true', help='Windows: no crea el acceso directo')
    a = ap.parse_args()
    if not os.path.isfile(os.path.join(ORIGEN, 'server.js')):
        sys.exit(f'No encuentro la app dentro de la skill ({ORIGEN}). Reinstala la skill o usa el repositorio.')
    dest = os.path.abspath(os.path.expanduser(a.dest)); app = os.path.join(dest, 'pizarra-flujos')
    ya = os.path.isfile(os.path.join(app, 'server.js'))
    n = copiar(ORIGEN, app)
    try:
        ver = json.load(open(os.path.join(app, 'package.json'), encoding='utf-8')).get('version', '')
    except Exception:
        ver = ''
    print(f"{'Actualizada' if ya else 'Instalada'} la Pizarra de flujos {ver} en {app} ({n} archivos).")
    if a.proyecto:
        nombre = a.proyecto.strip().replace('/', '-').replace('\\', '-')
        p = os.path.join(dest, nombre, 'pizarra'); os.makedirs(p, exist_ok=True)
        print(f'Proyecto listo: {os.path.join(dest, nombre)}')
    nv = version_node()
    puerto, abierta = puerto_libre(a.puerto, dest)
    if nv < 18:
        print('AVISO: falta Node.js 18 o posterior (https://nodejs.org). En Windows, INSTALAR.cmd ofrece instalarlo con winget.')
    else:
        print(f'Node.js {nv} encontrado.')
    if nv < 18:
        return
    url = f'http://localhost:{puerto}/'
    if os.name == 'nt':
        if not a.sin_icono:
            crear_icono(app, puerto)
        if a.abrir:   # el lanzador arranca el servidor si hace falta y abre la ventana
            subprocess.Popen(['wscript', os.path.join(app, 'iniciar-pizarra.vbs'), f'/puerto:{puerto}'])
            print(f'Pizarra abierta: {url}')
    elif a.abrir:
        if not abierta:
            subprocess.Popen(['node', 'server.js', '--no-open', '--port', str(puerto)], cwd=app, start_new_session=True,
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            time.sleep(1.5)
        webbrowser.open(url)
        print(f'Pizarra abierta: {url}')
    else:
        print(f'Para abrirla: node "{os.path.join(app, "server.js")}"  (pantalla de inicio en {url})')


if __name__ == '__main__':
    main()
