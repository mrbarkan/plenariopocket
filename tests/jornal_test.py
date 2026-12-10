"""Testes das regras editoriais do Jornal do Plenário.
Uso: python3 -I -m unittest discover -s tests -p 'jornal_test.py'"""
import json, pathlib, re, subprocess, sys, tempfile, unittest

RAIZ = pathlib.Path(__file__).resolve().parent.parent


class Jornal(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        subprocess.run([sys.executable, '-I', str(RAIZ / 'tools/jornal.py'), str(RAIZ / 'public/app.js'), cls.tmp.name],
                       check=True, capture_output=True)
        cls.ed = json.loads(pathlib.Path(cls.tmp.name, 'edicao.json').read_text())
        cls.segs = cls.ed['segmentos']
        cls.materias = [s for s in cls.segs if s['tipo'] not in ('abertura', 'encerramento')]

    def test_publicado_igual_ao_gerado(self):
        """public/jornal/edicao.json tem de ser o que o gerador produz hoje."""
        pub = json.loads((RAIZ / 'public/jornal/edicao.json').read_text())
        self.assertEqual(pub, self.ed, 'rode python3 -I tools/jornal.py de novo')

    def test_abre_e_fecha(self):
        self.assertEqual(self.segs[0]['tipo'], 'abertura')
        self.assertEqual(self.segs[-1]['tipo'], 'encerramento')
        self.assertIn('Pode conter erros', self.segs[-1]['fala'])

    def test_toda_materia_tem_fonte_https(self):
        for s in self.materias:
            self.assertTrue(s['fontes'], s['id'])
            for f in s['fontes']:
                self.assertTrue(f['url'].startswith('https://'), f)

    def test_um_acontecimento_por_materia(self):
        ids = [s['id'] for s in self.segs]
        self.assertEqual(len(ids), len(set(ids)))
        principais = [s['fontes'][0]['url'] for s in self.materias]
        self.assertEqual(len(principais), len(set(principais)), 'a mesma fonte abriu duas matérias')
        # notícias sobre a votação viram fontes dela, não matérias à parte
        voto = next(s for s in self.segs if s['tipo'] == 'voto')
        for s in self.materias:
            if s['tipo'] == 'noticia':
                self.assertNotIn('ajuste fiscal', s['titulo'].lower())
        self.assertGreater(len(voto['fontes']), 1)

    def test_manchete_sempre_com_veiculo(self):
        for s in self.materias:
            if s['tipo'] == 'noticia':
                self.assertIn('Manchete d', s['fala'])
                veic = s['fontes'][0]['nome'].split(' (')[0]
                self.assertIn(veic, s['fala'])

    def test_sem_aspas_de_fala(self):
        """Nada de citação direta atribuída a pessoas: aspas só podem vir de ementa oficial."""
        for s in self.segs:
            fora = s['fala'].split('A ementa oficial diz:')[0]
            self.assertNotRegex(fora, r'["“”]', s['id'])

    def test_frases_cobrem_a_fala(self):
        for s in self.segs:
            self.assertEqual(' '.join(f['fala'] for f in s['frases']), s['fala'], s['id'])
            for f in s['frases']:
                self.assertTrue(f['voz'])
                self.assertNotRegex(f['voz'], r'\((?:PT|PL|PSOL|NOVO|PSB|PP|PODE|MDB|PSD|PCdoB|REPUBLICANOS|UNIÃO)\)')

    def test_placar_bate_com_a_bancada(self):
        voto = next(s for s in self.segs if s['tipo'] == 'voto')
        p = voto['placar']
        self.assertIn(f"{p['sim']} votaram sim", voto['fala'])
        self.assertIn(f"{p['nao']} votaram não", voto['fala'])
        self.assertIn(f"Dos {p['sim'] + p['nao'] + p['outros']} deputados", voto['fala'])

    def test_checagem_de_numeros_pega_erro(self):
        sys.path.insert(0, str(RAIZ / 'tools'))
        import importlib.util
        spec = importlib.util.spec_from_file_location('jornal', RAIZ / 'tools/jornal.py')
        j = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(j)
        j.checa_numeros(dict(id='ok', fala='Passou por 353 a 128.'), ['353', 128])
        with self.assertRaises(SystemExit):
            j.checa_numeros(dict(id='inventado', fala='Passou por 354 a 128.'), ['353', 128])

    def test_retratos_so_de_quem_aparece(self):
        usados = {str(i) for s in self.segs for i in s['deps']}
        self.assertEqual(set(self.ed['deps']), usados)


if __name__ == '__main__':
    unittest.main()
