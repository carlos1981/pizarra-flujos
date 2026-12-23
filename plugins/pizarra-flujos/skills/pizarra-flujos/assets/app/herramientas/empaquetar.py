#!/usr/bin/env python3
"""Prepara el plugin y las skills a partir del código de la app.

    python3 herramientas/empaquetar.py

Ejecútalo antes de cada commit en el que cambie la app o las skills:
1. Copia la app (app/, server.js, lanzadores…) dentro de la skill pizarra-flujos (assets/app),
   para que la skill pueda instalarla o publicarla desde cero sin el repositorio.
2. Copia herramientas/pizarra_build.py a scripts/ de la skill (una sola fuente).
3. Pone la versión de package.json en plugin.json y marketplace.json.
4. Genera dist/pizarra-flujos.skill y dist/disenar-en-pizarra.skill para subirlas a Claude.
"""
import json, os, shutil, zipfile

R = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PLUG = os.path.join(R, 'plugins', 'pizarra-flujos')
SK = os.path.join(PLUG, 'skills')
APP_FILES = ['server.js', 'chat.js', 'update.js', 'skills.js', 'package.json', 'README.md', 'CLAUDE.md', 'LEEME.txt', 'Instalar.vbs', 'abrir-pizarra.cmd',
             'iniciar-pizarra.vbs', 'crear-acceso-directo.vbs', 'pizarra.ico', 'pizarra.png', 'apariencia.ejemplo.json', '.gitignore']
APP_DIRS = ['app', 'instalador', 'herramientas', 'plantilla-proyecto']


def main():
    ver = json.load(open(os.path.join(R, 'package.json'), encoding='utf-8'))['version']
    dst = os.path.join(SK, 'pizarra-flujos', 'assets', 'app')
    shutil.rmtree(dst, ignore_errors=True); os.makedirs(dst)
    for f in APP_FILES:
        if os.path.exists(os.path.join(R, f)): shutil.copy2(os.path.join(R, f), os.path.join(dst, f))
    for d in APP_DIRS:
        shutil.copytree(os.path.join(R, d), os.path.join(dst, d), ignore=shutil.ignore_patterns('__pycache__', '*.pyc', 'index.v*.html'))
    shutil.copy2(os.path.join(R, 'herramientas', 'pizarra_build.py'), os.path.join(SK, 'pizarra-flujos', 'scripts', 'pizarra_build.py'))
    for p in (os.path.join(PLUG, '.claude-plugin', 'plugin.json'), os.path.join(R, '.claude-plugin', 'marketplace.json')):
        j = json.load(open(p, encoding='utf-8'))
        if 'plugins' in j:
            for e in j['plugins']: e['version'] = ver
        else:
            j['version'] = ver
        json.dump(j, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2); open(p, 'a').write('\n')
    os.makedirs(os.path.join(R, 'dist'), exist_ok=True)
    for name in sorted(os.listdir(SK)):
        out = os.path.join(R, 'dist', name + '.skill')
        with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
            for raiz, dirs, archivos in os.walk(os.path.join(SK, name)):
                dirs[:] = [d for d in dirs if d != '__pycache__']
                for a in archivos:
                    full = os.path.join(raiz, a); z.write(full, os.path.relpath(full, SK))
        print(f'dist/{name}.skill  ({os.path.getsize(out) // 1024} KB)')
    print(f'Versión {ver}: plugin y skills al día.')


if __name__ == '__main__':
    main()
