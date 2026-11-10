# -*- coding: utf-8 -*-
"""Empurra o dados.json para a lista do grupo no Firestore.

POR QUE ESTE SCRIPT EXISTE
--------------------------
O site (lista_compras_interativa.html) traz os itens embutidos no HTML, mas isso
e so a SEMENTE. Quem manda no que cada aluno ve e o documento do Firestore: o
site le o documento no onSnapshot e sobrescreve o cache do navegador com ele.

Entao publicar o site NAO basta. Trocar uma peca exige dois passos:
    1. python compras_projeto/buscar_aliexpress.py --sync   (dados.json -> HTML)
    2. python compras_projeto/atualizar_firebase.py --itens X  (dados.json -> nuvem)
Sem o passo 2, os colegas continuam vendo a peca antiga.

USO
---
    python compras_projeto/atualizar_firebase.py --itens POT-04 POT-03
        ensaio: mostra o que faria, sem gravar

    python compras_projeto/atualizar_firebase.py --itens POT-04 --aplicar
        grava as opcoes desses itens, lendo do dados.json

    python compras_projeto/atualizar_firebase.py --dispensar CAM-05 --aplicar
        move o item para a Lista 2 e zera as opcoes dele

    python compras_projeto/atualizar_firebase.py --resetar-escolhas --aplicar
        devolve TODOS os itens para a Lista 1 (ninguem fica como responsavel)

    python compras_projeto/atualizar_firebase.py --backup
        so baixa o documento atual para output/, sem mexer em nada

SEMPRE faz backup do documento em output/ antes de gravar.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

BASE = Path(__file__).resolve().parent
RAIZ = BASE.parent
DADOS = BASE / "dados.json"
BACKUPS = RAIZ / "output" / "backups_firebase"

# Estes valores nao sao senha: o Firebase foi feito para eles ficarem no site.
# Quem protege os dados sao as Regras do Firestore. Mesmos valores do
# firebase-config.js que ja esta publicado.
PROJ = "projeto-integrador-bd5ba"
KEY = "AIzaSyAwaZM5TcEoj42ikujy5onP9ReZHKbtzoA"
DOC = "listas/projeto-integrador"
URL = f"https://firestore.googleapis.com/v1/projects/{PROJ}/databases/(default)/documents/{DOC}"


# --------------------------------------------------------------------------- #
# Conversao entre o JSON tipado do Firestore e o Python
# --------------------------------------------------------------------------- #
def desvalor(v):
    k, x = next(iter(v.items()))
    if k == "nullValue":
        return None
    if k == "booleanValue":
        return bool(x)
    if k == "integerValue":
        return int(x)
    if k == "doubleValue":
        return float(x)
    if k in ("stringValue", "timestampValue"):
        return x
    if k == "arrayValue":
        return [desvalor(i) for i in x.get("values", [])]
    if k == "mapValue":
        return {a: desvalor(b) for a, b in x.get("fields", {}).items()}
    raise ValueError(f"tipo do Firestore nao tratado: {k}")


def valor(p):
    if p is None:
        return {"nullValue": None}
    if isinstance(p, bool):
        return {"booleanValue": p}
    if isinstance(p, int):
        return {"integerValue": str(p)}
    if isinstance(p, float):
        return {"doubleValue": p}
    if isinstance(p, str):
        return {"stringValue": p}
    if isinstance(p, list):
        return {"arrayValue": {"values": [valor(i) for i in p]}}
    if isinstance(p, dict):
        return {"mapValue": {"fields": {a: valor(b) for a, b in p.items()}}}
    raise ValueError(f"tipo Python nao tratado: {type(p)}")


def ler_nuvem() -> dict:
    try:
        with urllib.request.urlopen(f"{URL}?key={KEY}", timeout=30) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        sys.exit(f"Falhou ao ler o documento (HTTP {e.code}): "
                 f"{e.read().decode('utf-8', 'replace')[:300]}")
    except urllib.error.URLError as e:
        sys.exit(f"Sem conexao com o Firestore: {e.reason}")


def gravar_nuvem(store: dict, membros: list, motivo: str) -> None:
    corpo = {"fields": {"store": valor(store), "membros": valor(membros),
                        "atualizadoPor": valor(motivo)}}
    qs = "&".join(["key=" + KEY]
                  + [f"updateMask.fieldPaths={c}"
                     for c in ("store", "membros", "atualizadoPor")])
    req = urllib.request.Request(f"{URL}?{qs}",
                                 data=json.dumps(corpo).encode("utf-8"),
                                 headers={"Content-Type": "application/json"},
                                 method="PATCH")
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            print(f"\nGRAVADO no Firestore (HTTP {r.status}).")
    except urllib.error.HTTPError as e:
        sys.exit(f"\nFALHOU HTTP {e.code}: "
                 f"{e.read().decode('utf-8', 'replace')[:600]}")


def salvar_backup(raw: dict) -> Path:
    BACKUPS.mkdir(parents=True, exist_ok=True)
    nome = BACKUPS / f"firestore_{dt.datetime.now():%Y-%m-%d_%H%M%S}.json"
    nome.write_text(json.dumps(raw, ensure_ascii=False, indent=1), encoding="utf-8")
    return nome


# --------------------------------------------------------------------------- #
def main() -> None:
    p = argparse.ArgumentParser(
        description="Empurra o dados.json para a lista do grupo no Firestore.")
    p.add_argument("--itens", nargs="*", default=[], metavar="ID",
                   help="IDs cujas opcoes vao ser substituidas pelas do dados.json")
    p.add_argument("--dispensar", nargs="*", default=[], metavar="ID",
                   help="IDs a mover para a Lista 2, com as opcoes zeradas")
    p.add_argument("--resetar-escolhas", action="store_true",
                   help="devolve TODOS os itens para a Lista 1 (sem responsavel)")
    p.add_argument("--manter-comprados", action="store_true",
                   help="com --resetar-escolhas, preserva quem ja marcou comprado")
    p.add_argument("--backup", action="store_true",
                   help="so baixa o documento atual e sai")
    p.add_argument("--aplicar", action="store_true",
                   help="grava de verdade (sem isto, e so ensaio)")
    a = p.parse_args()

    raw = ler_nuvem()
    destino = salvar_backup(raw)
    print(f"backup do documento atual: {destino}")
    if a.backup:
        return

    if not (a.itens or a.dispensar or a.resetar_escolhas):
        p.error("nada a fazer: use --itens, --dispensar, --resetar-escolhas ou --backup")

    campos = raw.get("fields", {})
    store = desvalor(campos["store"]) if "store" in campos else {}
    membros = desvalor(campos["membros"]) if "membros" in campos else []

    seed = {i["id"]: i for i in json.loads(DADOS.read_text(encoding="utf-8"))["itens"]}

    for pid in a.itens:
        if pid not in seed:
            sys.exit(f"ERRO: {pid} nao existe no dados.json")
        d = store.setdefault(pid, {"opcoes": []})
        antes = [o.get("preco") for o in d.get("opcoes", [])]
        d["opcoes"] = [dict(o) for o in seed[pid]["opcoes"]]
        d["senai"] = bool(seed[pid].get("senai"))
        print(f"TROCA      {pid}: opcoes {antes} -> "
              f"{[o.get('preco') for o in d['opcoes']]}")

    for pid in a.dispensar:
        d = store.setdefault(pid, {"opcoes": []})
        d["opcoes"] = []
        d["senai"] = True
        d.pop("responsavel", None)
        d.pop("comprado", None)
        print(f"DISPENSA   {pid}: movido para a Lista 2, opcoes zeradas")

    if a.resetar_escolhas:
        zerados, mantidos = [], []
        for pid, d in store.items():
            if not isinstance(d, dict):
                continue
            if a.manter_comprados and d.get("comprado"):
                mantidos.append(f"{pid} ({d.get('responsavel')})")
                continue
            if d.pop("responsavel", None) is not None:
                zerados.append(pid)
            d.pop("comprado", None)
        print(f"\nRESET: {len(zerados)} itens voltaram para a Lista 1")
        if zerados:
            print("  " + ", ".join(sorted(zerados)))
        if mantidos:
            print(f"PRESERVADOS (ja comprados): {', '.join(sorted(mantidos))}")

    print(f"\nMembros do grupo (intactos): {membros}")

    if not a.aplicar:
        print("\n[ensaio] nada foi gravado. Repita com --aplicar para gravar.")
        return

    partes = []
    if a.itens:
        partes.append("itens " + ",".join(a.itens))
    if a.dispensar:
        partes.append("dispensados " + ",".join(a.dispensar))
    if a.resetar_escolhas:
        partes.append("escolhas zeradas")
    gravar_nuvem(store, membros, "; ".join(partes)[:200])


if __name__ == "__main__":
    main()
