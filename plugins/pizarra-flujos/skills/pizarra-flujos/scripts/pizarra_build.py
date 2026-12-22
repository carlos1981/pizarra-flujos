#!/usr/bin/env python3
"""Pizarra de flujos: crea pasos y demás elementos a partir de una especificación sencilla.

Modos:
  python3 pizarra_build.py --inspect --project "<carpeta del proyecto>"
      Resume lo que ya hay: pizarras, tarjetas (id, tipo, título, posición), equipos, personas y glosario.
  python3 pizarra_build.py spec.json --project "<carpeta del proyecto>" [--dry-run]
      Escribe los elementos directamente en <proyecto>/pizarra/ (la pizarra abierta se actualiza sola).
  python3 pizarra_build.py spec.json --project "<carpeta nueva>" --new
      Igual, pero crea la carpeta del flujo si no existe (la app la muestra en su pantalla de inicio).
  python3 pizarra_build.py spec.json --bundle salida.json [--name "Nombre del flujo"]
      Genera un .json para «Importar flujo (.json)» (pantalla de inicio de la app o botón de la pizarra).
  python3 pizarra_build.py spec.json --out-dir carpeta [--dblist boards=f1.txt --dblist boards/X/nodes=f2.txt ...]
      Para la pizarra compartida online (artefacto): deja un archivo por documento y un manifest.json
      listo para pasar a db_write_files en tandas de 50. Con --dblist se le dan los documentos que ya
      existen (salidas de db_list con as_file), para poder ampliar pizarras y tarjetas que ya están allí.

Formato de spec.json: ver SKILL.md («Especificación»).
Solo usa la biblioteca estándar de Python 3.8+.
"""
import argparse, json, os, random, re, string, sys, time, unicodedata

W, H_CARD, H_GAP, V_GAP = 240, 130, 300, 210
CARD_KINDS = {'paso', 'decision', 'ia', 'equipo', 'sistema', 'flujo', 'seguridad', 'registro', 'simulador'}
ALL_KINDS = CARD_KINDS | {'nota', 'tarea', 'accion', 'pin'}
PIN_W = 64
PIN_ALIAS = {'usuario': 'usuario', 'user': 'usuario', 'persona': 'usuario', 'aviso': 'aviso', '!': 'aviso', 'pendiente': 'pendiente', '?': 'pendiente', 'decision pendiente': 'pendiente'}
PTYPES = {'usuario', 'cliente', 'tecnico', 'responsable', 'equipo', 'externo', 'agente'}
SEG = re.compile(r'^[A-Za-z0-9_\-.~:@+]{1,200}$')
TCOL = ['#d61c4e', '#f77e21', '#fac213', '#181232', '#423f53', '#f693ae', '#fca562', '#747181']
ZCOL = {'nar', 'ros', 'ama', 'gri', 'osc'}
NOW = int(time.time() * 1000)

def uid():
    t = int(time.time() * 1000) + random.randint(0, 10 ** 6)
    s = ''
    while t: t, r = divmod(t, 36); s = (string.digits + string.ascii_lowercase)[r] + s
    return s + ''.join(random.choice(string.ascii_lowercase + string.digits) for _ in range(5))

def norm(s):
    s = unicodedata.normalize('NFD', str(s or '')); return ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower().strip()

def enc(seg):
    return re.sub(r'[^A-Za-z0-9_\-.]', lambda m: '%%%02X' % ord(m.group()), seg)

def dec(seg):
    return re.sub(r'%([0-9A-Fa-f]{2})', lambda m: chr(int(m.group(1), 16)), seg)

# ---------------- almacén: carpeta del proyecto o bundle en memoria ----------------
class Store:
    def __init__(self, project=None, base=None):
        self.project = project; self.data = os.path.join(project, 'pizarra') if project else None
        self.mem = {}      # documentos nuevos o cambiados (ruta -> datos)
        self.cache = {}
        self.base = base or {}   # documentos que ya existen en la pizarra compartida: ruta -> (datos, versión)

    def _file(self, path):
        segs = path.split('/'); return os.path.join(self.data, *[enc(s) for s in segs[:-1]], enc(segs[-1]) + '.json')

    def get(self, path):
        if path in self.mem: return self.mem[path]
        if path in self.base: return self.base[path][0]
        if not self.data: return None
        if path not in self.cache:
            try:
                with open(self._file(path), encoding='utf-8') as f: self.cache[path] = json.load(f)
            except Exception: self.cache[path] = None
        return self.cache[path]

    def list(self, col):
        out = {}
        if self.data:
            d = os.path.join(self.data, *[enc(s) for s in col.split('/')])
            if os.path.isdir(d):
                for name in os.listdir(d):
                    if name.endswith('.json'):
                        i = dec(name[:-5])
                        try:
                            with open(os.path.join(d, name), encoding='utf-8') as f: out[i] = json.load(f)
                        except Exception: pass
        pre = col + '/'
        for p, (v, _) in self.base.items():
            if p.startswith(pre) and '/' not in p[len(pre):]: out[p[len(pre):]] = v
        for p, v in self.mem.items():
            if p.startswith(pre) and '/' not in p[len(pre):]: out[p[len(pre):]] = v
        return out

    def put(self, path, data):
        segs = path.split('/')
        assert len(segs) % 2 == 0 and all(SEG.match(s) for s in segs), 'ruta no válida: ' + path
        self.mem[path] = data

    def commit(self):
        for path, data in self.mem.items():
            fn = self._file(path); os.makedirs(os.path.dirname(fn), exist_ok=True)
            tmp = fn + '.tmp'
            with open(tmp, 'w', encoding='utf-8') as f: f.write(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
            os.replace(tmp, fn)

# ---------------- inspección ----------------
def inspect(store):
    boards = store.list('boards')
    print('PIZARRAS')
    for bid, b in sorted(boards.items(), key=lambda x: x[1].get('at0', 0)):
        par = b.get('parent')
        print(f"- {bid}: «{b.get('name','')}»" + (f"  (interna de la tarjeta {par.get('n')} en {par.get('b')})" if par else '  (principal)'))
        nodes = store.list(f'boards/{bid}/nodes')
        for nid, n in sorted(nodes.items(), key=lambda x: (x[1].get('y', 0), x[1].get('x', 0))):
            extra = f" w={n.get('w')} h={n.get('h')}" if n.get('kind') == 'zona' else ''
            teams = f" equipos={n.get('teams')}" if n.get('teams') else ''
            print(f"    · {nid} [{n.get('kind')}] «{n.get('title','')}» x={n.get('x')} y={n.get('y')}{extra}{teams}" + (f" pizarra_interna={n['child']}" if n.get('child') else ''))
        edges = store.list(f'boards/{bid}/edges')
        if edges: print(f"    flechas: " + ', '.join(f"{e.get('from')}→{e.get('to')}" + (f"({e['label']})" if e.get('label') else '') for e in edges.values()))
        gl = store.list(f'boards/{bid}/glossary')
        if gl: print(f"    glosario ({len(gl)}): " + ', '.join(sorted(g.get('term', '') for g in gl.values())))
    tasks = store.list('tasks')
    if tasks: print('TAREAS'); [print(f"- {i}: «{t.get('title')}» pizarra={t.get('board')} hecha={t.get('done')}") for i, t in tasks.items()]
    teams = store.list('teams')
    print('EQUIPOS: ' + (', '.join(f"{t.get('name')} ({i})" for i, t in teams.items()) or 'ninguno'))
    people = store.list('people')
    print('PERSONAS: ' + (', '.join(sorted(p.get('name', '') for p in people.values())) or 'ninguna'))

# ---------------- construcción ----------------
def build(spec, store, bundle_mode):
    log = []
    board_spec = spec.get('board') or {}
    boards = store.list('boards')
    # 1) pizarra de destino
    if board_spec.get('id'):
        bid = board_spec['id']
        if bid not in boards:
            if bundle_mode or board_spec.get('name'):
                store.put(f'boards/{bid}', {'name': board_spec.get('name') or bid, 'at0': NOW}); log.append(f'pizarra nueva {bid}')
            else:
                sys.exit(f'No existe la pizarra «{bid}». Usa --inspect para ver las que hay.')
    else:
        b = {'name': board_spec.get('name') or spec.get('name') or 'Nuevo flujo', 'at0': NOW}
        pc = board_spec.get('parentCard')  # "idPizarra/idTarjeta": pizarra interna de esa tarjeta
        if pc:
            if bundle_mode: sys.exit('parentCard solo funciona escribiendo en el proyecto (--project).')
            pb, pn = pc.split('/'); card = store.get(f'boards/{pb}/nodes/{pn}')
            if not card: sys.exit(f'No existe la tarjeta {pc}.')
            if card.get('child') and store.get(f"boards/{card['child']}"):
                bid = card['child']; log.append(f'se usa la pizarra interna que ya tenía la tarjeta: {bid}')
            else:
                bid = uid(); b['parent'] = {'b': pb, 'n': pn}; b['name'] = board_spec.get('name') or card.get('title') or 'Pizarra interna'
                store.put(f'boards/{bid}', b); card = dict(card); card['child'] = bid; card['at'] = NOW; store.put(f'boards/{pb}/nodes/{pn}', card)
                log.append(f'pizarra interna nueva {bid} para la tarjeta {pn}')
        else:
            bid = uid(); store.put(f'boards/{bid}', b); log.append(f'pizarra nueva {bid} «{b["name"]}»')
    root = bid
    seen = set()
    while True:
        bd = store.get(f'boards/{root}')
        if not bd or not bd.get('parent') or root in seen: break
        seen.add(root); root = bd['parent']['b']

    # 2) equipos y personas
    teams = store.list('teams'); people = store.list('people')
    team_by = {norm(t.get('name')): i for i, t in teams.items()}
    people_by = {}
    for i, p in people.items():
        for n in [p.get('name')] + str(p.get('alias') or '').split(','):
            if norm(n): people_by[norm(n)] = i
    for p in spec.get('people', []):
        if norm(p.get('name')) in people_by: continue
        i = uid(); d = {k: p.get(k, '') for k in ('name', 'alias', 'role', 'area', 'email', 'phone', 'notes')}; d['at'] = NOW
        store.put(f'people/{i}', d); people_by[norm(p['name'])] = i; log.append(f'persona {d["name"]}')
    def team_id(name, info=None):
        k = norm(name)
        if k in team_by: return team_by[k]
        i = uid(); info = info or {}
        d = {'name': name.strip(), 'color': info.get('color') or TCOL[len(team_by) % len(TCOL)], 'desc': info.get('desc', ''),
             'members': [people_by[norm(m)] for m in info.get('members', []) if norm(m) in people_by], 'at': NOW}
        store.put(f'teams/{i}', d); team_by[k] = i; log.append(f'equipo {d["name"]}'); return i
    for t in spec.get('teams', []): team_id(t['name'], t)

    # 3) glosario (en la pizarra principal)
    gl = store.list(f'boards/{root}/glossary'); gl_by = {norm(g.get('term')): i for i, g in gl.items()}
    for g in spec.get('glossary', []):
        if norm(g.get('term')) in gl_by: continue
        i = uid(); d = {k: g.get(k, '') for k in ('term', 'alias', 'cat', 'def', 'more')}; d['at'] = NOW
        store.put(f'boards/{root}/glossary/{i}', d); gl_by[norm(d['term'])] = i; log.append(f'término {d["term"]}')

    # 4) elementos
    items = spec.get('items', [])
    layout = spec.get('layout', 'horizontal')
    refs = {}
    existing = store.list(f'boards/{bid}/nodes')
    for it in items:
        it.setdefault('kind', 'paso')
        if it['kind'] not in ALL_KINDS: sys.exit(f"Tipo no válido «{it['kind']}» (usa {sorted(ALL_KINDS)})")
        r = it.get('ref') or uid(); it['ref'] = r; refs[r] = uid()
    for it in items:
        if it['kind'] == 'pin': it['pin'] = PIN_ALIAS.get(norm(it.get('pin', 'usuario')), 'usuario')
    pins_free = [it for it in items if it['kind'] == 'pin' and not it.get('attach')]
    # las notas sueltas marcadas con "top": true van encima del flujo (resumen, supuestos…) y no cuentan para las columnas
    notes_top = [it for it in items if it['kind'] == 'nota' and it.get('top') and not it.get('attach')]
    main = [it for it in items if not it.get('attach') and it['kind'] != 'pin' and it not in notes_top]
    att = [it for it in items if it.get('attach') and it['kind'] != 'pin']
    pins_att = [it for it in items if it.get('attach') and it['kind'] == 'pin']

    def node_id(r):
        if isinstance(r, str) and r.startswith('@'): return r[1:]
        if r not in refs: sys.exit(f'Referencia desconocida en una flecha o adjunto: «{r}»')
        return refs[r]

    edges_spec = list(spec.get('edges', []))
    if spec.get('chain', not edges_spec):
        cards = [it for it in main]
        for a, b in zip(cards, cards[1:]): edges_spec.append({'from': a['ref'], 'to': b['ref']})

    # rango (columna) por camino más largo, ignorando flechas que vuelven atrás
    order = {it['ref']: k for k, it in enumerate(main)}
    rank = {it['ref']: 0 for it in main}
    for _ in range(len(main)):
        changed = False
        for e in edges_spec:
            a, b = e.get('from'), e.get('to')
            if a in rank and b in rank and order[a] < order[b] and rank[b] < rank[a] + 1: rank[b] = rank[a] + 1; changed = True
        if not changed: break
    # cada zona ocupa sus propias columnas (en el orden en que aparecen), para que las cajas no se monten
    zmem = [m for m in ([r for r in z.get('items', []) if r in rank] for z in spec.get('zones', []) if not z.get('rect')) if m]
    zmem.sort(key=lambda m: min((rank[r], order[r]) for r in m))
    for _ in range(len(main) if len(zmem) > 1 else 0):
        changed = False
        for i, a in enumerate(zmem):
            for b in zmem[i + 1:]:
                if set(a) & set(b): continue   # zonas anidadas o que comparten elementos
                first = max(rank[r] for r in a) + 1
                for r in b:
                    if rank[r] < first: rank[r] = first; changed = True
        for e in edges_spec:
            a, b = e.get('from'), e.get('to')
            if a in rank and b in rank and order[a] < order[b] and rank[b] < rank[a] + 1: rank[b] = rank[a] + 1; changed = True
        if not changed: break
    def zone_gap(rk):   # hueco extra entre una zona y la siguiente
        return 80 * max([i for i, m in enumerate(zmem) if min(rank[r] for r in m) <= rk] or [0])
    # origen: a la derecha (o debajo) de lo que ya hay
    ox, oy = (spec.get('origin') or {}).get('x'), (spec.get('origin') or {}).get('y')
    if ox is None or oy is None:
        pts = [(n.get('x', 0), n.get('y', 0), n.get('x', 0) + (n.get('w') or W), n.get('y', 0) + (n.get('h') or H_CARD)) for n in existing.values()]
        if pts and spec.get('place', 'right') == 'below': ox, oy = min(p[0] for p in pts), max(p[3] for p in pts) + 220
        elif pts: ox, oy = max(p[2] for p in pts) + 260, min(p[1] for p in pts)
        else: ox, oy = 0, 0
    rows = {}
    pos = {}
    per = {}
    for it in att: per[it['attach']] = per.get(it['attach'], 0) + 1
    extra = max(per.values()) if per else 0
    vg = V_GAP + extra * 160 if layout != 'vertical' else V_GAP
    hg = H_GAP + (W + 60 if extra and layout == 'vertical' else 0)
    pins_per = {}
    for it in pins_att: pins_per[it['attach']] = pins_per.get(it['attach'], 0) + 1
    if pins_att: vg = max(vg, 340)   # sitio para el pin y su nombre encima de la tarjeta
    col = H_GAP + (80 if max(pins_per.values(), default=0) > 1 else 0)
    for it in sorted(main, key=lambda i: (rank[i['ref']], order[i['ref']])):
        rk = rank[it['ref']]; row = rows.get(rk, 0); rows[rk] = row + 1
        if layout == 'vertical': pos[it['ref']] = (ox + row * hg, oy + rk * vg + zone_gap(rk))
        else: pos[it['ref']] = (ox + rk * col + zone_gap(rk), oy + row * vg)
    att_count = {}
    for it in att:
        p = it['attach']; base = pos.get(p)
        if base is None:
            n = existing.get(p[1:] if p.startswith('@') else p)
            base = (n['x'], n['y']) if n else (ox, oy)
        k = att_count.get(p, 0); att_count[p] = k + 1
        pos[it['ref']] = (base[0] + W + 60 + k * 30, base[1] + k * 150) if layout == 'vertical' else (base[0] + k * 30, base[1] + V_GAP - 20 + k * 150)
        edges_spec.append({'from': p, 'to': it['ref'], 'fs': 'r' if layout == 'vertical' else 'b', 'ts': 'l' if layout == 'vertical' else 't'})
    pin_count = {}
    for it in pins_att:
        p = it['attach']; base = pos.get(p)
        if base is None:
            n = existing.get(p[1:] if p.startswith('@') else p)
            base = (n['x'], n['y']) if n else (ox, oy)
        k = pin_count.get(p, 0); pin_count[p] = k + 1
        pos[it['ref']] = (base[0] + W / 2 - PIN_W / 2 + (k - (pins_per[p] - 1) / 2) * 180, base[1] - 160)
        edges_spec.append({'from': it['ref'], 'to': p, 'fs': 'b', 'ts': 't'})
    for k, it in enumerate(pins_free):
        pos[it['ref']] = (ox + k * 110, oy - 170)
    top_y = min([y for (x, y) in pos.values()] or [oy])
    for k, it in enumerate(notes_top):
        pos[it['ref']] = (ox + k * 300, top_y - (420 if spec.get('zones') else 320))
    if spec.get('offset'):
        dx, dy = spec['offset'].get('x', 0), spec['offset'].get('y', 0); pos = {k: (x + dx, y + dy) for k, (x, y) in pos.items()}

    for it in items:
        x, y = pos[it['ref']]; i = refs[it['ref']]; kind = it['kind']
        d = {'kind': kind, 'title': it.get('title', ''), 'x': int(x), 'y': int(y), 'owner': it.get('owner', ''), 'tags': it.get('tags', []),
             'checks': [{'t': c, 'd': False} if isinstance(c, str) else c for c in it.get('checks', [])], 'notes': it.get('notes', it.get('description', '')), 'at': NOW}
        if it.get('people'): d['people'] = [people_by[norm(n)] for n in it['people'] if norm(n) in people_by]
        if it.get('terms'): d['terms'] = [gl_by[norm(n)] for n in it['terms'] if norm(n) in gl_by]
        if it.get('dur'): d['dur'] = str(it['dur'])
        if it.get('gherkin') and (kind in CARD_KINDS or kind == 'accion'): d['gherkin'] = str(it['gherkin']).strip() + '\n'
        if it.get('limits') and (kind in CARD_KINDS or kind == 'accion'):
            d['limits'] = [{'t': l, 'st': 'pend', 'how': ''} if isinstance(l, str) else
                           {'t': str(l.get('t', '')), 'st': l.get('st', 'pend') if l.get('st') in ('pend', 'ok', 'na') else 'pend', 'how': str(l.get('how', ''))}
                           for l in it['limits'] if (l if isinstance(l, str) else l.get('t'))]
        if kind == 'pin':
            d['pin'] = it['pin']; d['ptype'] = it.get('ptype') if it.get('ptype') in PTYPES else ('equipo' if it.get('team') else 'usuario')
            if it.get('person') and norm(it['person']) in people_by: d['ref'] = {'t': 'p', 'id': people_by[norm(it['person'])]}
            elif it.get('team'): d['ref'] = {'t': 'q', 'id': team_id(it['team'])}
            if not d['title'] and d['pin'] != 'usuario': d['title'] = 'Aviso' if d['pin'] == 'aviso' else 'Decisión pendiente'
        if kind in CARD_KINDS:
            d['status'] = it.get('status', 'pend')
            f = it.get('fields', {}); d['fields'] = [{'k': k, 'v': str(v)} for k, v in (f.items() if isinstance(f, dict) else [(x['k'], x['v']) for x in f])]
            if it.get('teams'): d['teams'] = [team_id(n) for n in it['teams']]
        elif kind == 'nota': d['color'] = it.get('color', 'yel')
        elif kind == 'accion': d.update(trigger=it.get('trigger', ''), system=it.get('system', ''), mode=it.get('mode', 'auto'), stage=it.get('stage', 'actual'))
        if kind == 'tarea':
            d.update(done=bool(it.get('done', False)), due=it.get('due', ''), prio=it.get('prio', 'media'), board=bid)
            store.put(f'tasks/{i}', d)
        else:
            store.put(f'boards/{bid}/nodes/{i}', d)
    log.append(f'{len(items)} elementos en la pizarra {bid}')

    # 5) flechas
    default_fs, default_ts = ('b', 't') if layout == 'vertical' else ('r', 'l')
    n_e = 0
    for e in edges_spec:
        a, b = node_id(e['from']), node_id(e['to'])
        d = {'from': a, 'to': b, 'label': e.get('label', ''), 'fs': e.get('fs', default_fs), 'ts': e.get('ts', default_ts), 'at': NOW}
        if e.get('loop'):
            lp = e['loop'] if isinstance(e['loop'], dict) else {}
            d['loop'] = {'max': int(lp.get('max', 3) or 3), 'until': str(lp.get('until', ''))}
        if e.get('p') is not None: d['p'] = max(0, min(100, float(e['p'])))
        if e.get('run') in ('si', 'no'): d['run'] = e['run']
        store.put(f'boards/{bid}/edges/{uid()}', d); n_e += 1
    log.append(f'{n_e} flechas')

    # 6) zonas que envuelven elementos
    for z in spec.get('zones', []):
        mem = [m for m in z.get('items', [])]
        boxes = []
        for m in mem:
            if m in pos: x, y = pos[m]; boxes.append((x, y, x + W, y + H_CARD))  # (los pins caben de sobra)
            elif m.startswith('@') and m[1:] in existing: n = existing[m[1:]]; boxes.append((n['x'], n['y'], n['x'] + W, n['y'] + H_CARD))
        for it in pins_att:   # los pins de sus tarjetas también quedan dentro de la zona
            if it['attach'] in mem and it['ref'] in pos: x, y = pos[it['ref']]; boxes.append((x, y, x + PIN_W, y + 130))
        r = z.get('rect')
        if r: x1, y1, x2, y2 = r['x'], r['y'], r['x'] + r['w'], r['y'] + r['h']
        elif not boxes: continue
        else: x1, y1, x2, y2 = min(b[0] for b in boxes) - 40, min(b[1] for b in boxes) - 80, max(b[2] for b in boxes) + 40, max(b[3] for b in boxes) + 40
        f = z.get('fields', {})
        d = {'kind': 'zona', 'title': z.get('title', 'Zona'), 'x': int(x1), 'y': int(y1), 'w': int(x2 - x1), 'h': int(y2 - y1),
             'color': z.get('color', 'nar') if z.get('color', 'nar') in ZCOL else 'nar', 'notes': z.get('notes', ''), 'tags': z.get('tags', []),
             'fields': [{'k': k, 'v': str(v)} for k, v in (f.items() if isinstance(f, dict) else [(x['k'], x['v']) for x in f])], 'checks': [], 'owner': '', 'at': NOW}
        if z.get('teams'): d['teams'] = [team_id(n) for n in z['teams']]
        if z.get('loop'):
            lp = z['loop'] if isinstance(z['loop'], dict) else {}
            d['loop'] = {'max': int(lp.get('max', 3) or 3), 'until': str(lp.get('until', ''))}
        store.put(f'boards/{bid}/nodes/{uid()}', d); log.append(f'zona «{d["title"]}»')

    # 7) número de tarjetas de la pizarra interna en la tarjeta madre
    bd = store.get(f'boards/{bid}')
    if bd and bd.get('parent') and not bundle_mode:
        pb, pn = bd['parent']['b'], bd['parent']['n']; card = store.get(f'boards/{pb}/nodes/{pn}')
        if card:
            n_cards = sum(1 for n in store.list(f'boards/{bid}/nodes').values() if n.get('kind') in CARD_KINDS)
            card = dict(card); card['childCount'] = n_cards; store.put(f'boards/{pb}/nodes/{pn}', card)
    return bid, refs, log

def load_dblist(specs):
    """Lee salidas de db_list (as_file): una línea JSON por documento con id, data y version."""
    base = {}
    for sp in specs:
        col, _, fn = sp.partition('=')
        with open(fn, encoding='utf-8') as f:
            for line in f:
                i = line.find('{"')
                if i < 0: continue
                try: o = json.loads(line[i:])
                except Exception: continue
                if 'id' in o and 'data' in o: base[f"{col.strip('/')}/{o['id']}"] = (o['data'], o.get('version'))
    return base

def main():
    # La consola de Windows usa cp1252 y no puede imprimir «→»: sin esto el script se cae antes de guardar.
    for s in (sys.stdout, sys.stderr):
        if hasattr(s, 'reconfigure'): s.reconfigure(encoding='utf-8', errors='replace')
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('spec', nargs='?'); ap.add_argument('--project'); ap.add_argument('--bundle'); ap.add_argument('--name')
    ap.add_argument('--inspect', action='store_true'); ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--new', action='store_true', help='crea la carpeta del proyecto si no existe')
    ap.add_argument('--out-dir', help='pizarra compartida: un archivo por documento + manifest.json para db_write_files')
    ap.add_argument('--dblist', action='append', default=[], help='colección=archivo de db_list (as_file) con lo que ya existe')
    a = ap.parse_args()
    if a.inspect:
        if not a.project: sys.exit('--inspect necesita --project')
        inspect(Store(a.project)); return
    if not a.spec or not (a.project or a.bundle or a.out_dir): ap.error('indica spec.json y --project, --bundle o --out-dir')
    with open(a.spec, encoding='utf-8') as f: spec = json.load(f)
    if a.project and not os.path.isdir(a.project):
        if a.new: os.makedirs(os.path.join(a.project, 'pizarra'), exist_ok=True); print('Carpeta de flujo creada: ' + a.project)
        else: sys.exit('No existe la carpeta del proyecto: ' + a.project + ' (usa --new para crearla)')
    base = load_dblist(a.dblist) if a.dblist else None
    store = Store(a.project if a.project else None, base)
    bid, refs, log = build(spec, store, bundle_mode=not a.project and not base)
    print('\n'.join('· ' + l for l in log))
    print('referencias → ids: ' + json.dumps(refs, ensure_ascii=False))
    if a.dry_run: print('(simulación: no se ha escrito nada)'); return
    if a.project:
        store.commit(); print(f'Escrito en {os.path.join(a.project, "pizarra")}. Pizarra: {bid}')
    elif a.out_dir:
        os.makedirs(a.out_dir, exist_ok=True); man = []
        for k, (path, data) in enumerate(sorted(store.mem.items(), key=lambda x: x[0].count('/'))):
            fp = os.path.abspath(os.path.join(a.out_dir, f'doc{k:03d}.json'))
            with open(fp, 'w', encoding='utf-8') as f: json.dump(data, f, ensure_ascii=False)
            e = {'op': 'set', 'path': path, 'file_path': fp}
            if path in store.base and store.base[path][1]: e['ifVersion'] = store.base[path][1]
            man.append(e)
        with open(os.path.join(a.out_dir, 'manifest.json'), 'w', encoding='utf-8') as f: json.dump(man, f, ensure_ascii=False, indent=1)
        print(f'{len(man)} documentos en {a.out_dir}. Pásalos a db_write_files en tandas de 50 (manifest.json). Pizarra: {bid}')
    else:
        out = {'formato': 'pizarra-flujos', 'version': 1, 'flujo': a.name or spec.get('name') or (spec.get('board') or {}).get('name') or 'Flujo importado',
               'exportado': time.strftime('%Y-%m-%dT%H:%M:%S'), 'docs': store.mem}
        with open(a.bundle, 'w', encoding='utf-8') as f: json.dump(out, f, ensure_ascii=False, indent=2)
        print(f'Generado {a.bundle} ({len(store.mem)} documentos). Pizarra: {bid}')

if __name__ == '__main__':
    main()
