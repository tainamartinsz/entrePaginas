import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { Book } from '../db/database';
import { Shelf, today } from './parts';
import { Home, Readings, Dashboard } from './Pages';
import { exportBackup, readBackup, restoreBackup } from '../services/backup';
import { requestPersistence, loadShelf } from '../services/library';
import { BookForm } from './BookForm';
import { LibraryFooter, PageBanner } from './Layout';

import { IoHome } from 'react-icons/io5';
import { FaBook, FaStar } from 'react-icons/fa';
import { MdSpaceDashboard } from 'react-icons/md';

export function App() {
  const data = useLiveQuery(loadShelf);
  const [editing, setEditing] = useState<string | null>(null);
  const [q, setQ] = useState(''),
    [genre, setGenre] = useState(''),
    [status, setStatus] = useState('');
  const [order, setOrder] = useState<'title' | 'authors'>('title');
  const [msg, setMsg] = useState('');
  const [pending, setPending] = useState<Awaited<ReturnType<typeof readBackup>>>();

  useEffect(() => {
    requestPersistence();
  }, []);

  const [page, setPage] = useState(location.hash.slice(1) || 'inicio');
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    const go = () => {
      setPage(location.hash.slice(1) || 'inicio');
      scrollTo(0, 0);
    };
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);

  const add = () => {
    setMsg('');
    setFinishing(false);
    setEditing('new');
  };

  const open = (b: Book) => {
    setMsg('');
    setFinishing(false);
    setEditing(b.id);
  };

  const finish = (b: Book) => {
    open(b);
    setFinishing(true);
  };

  async function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([new Uint8Array(await exportBackup())], {
        type: 'application/zip'
      })
    );
    a.download = `midnight-library-${today()}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function choose(input: HTMLInputElement) {
    const f = input.files?.[0];
    if (!f) return;

    try {
      setPending(await readBackup(new Uint8Array(await f.arrayBuffer())));
    } catch (e) {
      setMsg((e as Error).message);
    }

    input.value = '';
  }

  async function restore() {
    try {
      await restoreBackup(pending!);
      setMsg('Backup restaurado.');
    } catch {
      setMsg('A restauração falhou. Seus dados foram mantidos.');
    }
    setPending(undefined);
  }

  const all = data?.books ?? [];

  const books = all
    .filter(
      (b) =>
        (b.title + b.authors).toLowerCase().includes(q.toLowerCase()) &&
        (!genre || b.genres.includes(genre)) &&
        (!status || b.status === status)
    )
    .sort((a, b) => a[order].localeCompare(b[order], 'pt-BR'));

  const current = all.find((b) => b.id === editing);

  return (
    <>
      <nav className="navegacaoPrincipal">
        <p className="marcaAplicacao">
          Entre
          <br />
          Páginas
        </p>

        {[
          ['inicio', 'Início', 'linkInicio', IoHome],
          ['biblioteca', 'Biblioteca', 'linkBiblioteca', FaBook],
          ['leituras', 'Leituras', 'linkLeituras', FaStar],
          ['dashboard', 'Dashboard', 'linkEstatisticas', MdSpaceDashboard]
        ].map(([k, l, id, Icon]) => {
          const PageIcon = Icon as React.ElementType;

          return (
            <a
              id={id as string}
              key={k as string}
              href={`#${k}`}
              aria-current={page === k ? 'page' : undefined}
            >
              <PageIcon
                className="iconeInterface iconeNavegacao"
                aria-hidden="true"
                size={18}
              />
              {l as string}
            </a>
          );
        })}
      </nav>

      <img
        className="imagemDecorativaGato"
        src="../../public/imagemDecorativaGato.png"
        alt=""
        onError={(e) => e.currentTarget.remove()}
      />

      <main className="conteudoPrincipal">
        <p role="status">{msg}</p>

        {!data ? (
          <section className="secaoCarregamento">
            <p>Abrindo a biblioteca…</p>
          </section>
        ) : page === 'leituras' ? (
          <Readings books={all} covers={data.covers} open={open} add={add} finish={finish} />
        ) : page === 'dashboard' ? (
          <Dashboard books={all} />
        ) : page === 'biblioteca' ? (
          <>
            <PageBanner title="Minha biblioteca">
              <button
                id="btnAdicionarLivroBiblioteca"
                className="btnPrimario btnAdicionarLivro"
                onClick={add}
              >
                Adicionar livro
              </button>
            </PageBanner>

            <div className="filtrosBiblioteca">
              <input
                id="inpBuscarLivros"
                className="inpBuscaLivros"
                aria-label="Buscar"
                placeholder="Buscar título ou autor"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />

              <select
                id="selGeneroBiblioteca"
                aria-label="Gênero"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
              >
                <option value="">Todos os gêneros</option>
                {[...new Set(all.flatMap((b) => b.genres))].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>

              <select
                id="selStatusLeitura"
                aria-label="Status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">Todos os status</option>
                <option value="read">Lidos</option>
                <option value="want">Quero Ler</option>
              </select>

              <select
                id="selOrdenacaoLivros"
                aria-label="Ordem"
                value={order}
                onChange={(e) => setOrder(e.target.value as 'title' | 'authors')}
              >
                <option value="title">Por título</option>
                <option value="authors">Por autor</option>
              </select>
            </div>

            <Shelf books={books} covers={data.covers} open={open} />

            {!books.length && (
              <section className="secaoBibliotecaVazia">
                <p>
                  {all.length
                    ? 'Nenhum livro com esses filtros.'
                    : 'Sua primeira estante está esperando. Adicione um livro.'}
                </p>
              </section>
            )}
          </>
        ) : (
          <Home books={all} covers={data.covers} goals={data.goals} open={open} />
        )}

        <LibraryFooter
          bookCount={all.length}
          pending={pending}
          onExport={download}
          onChoose={choose}
          onRestore={restore}
          onCancelRestore={() => setPending(undefined)}
        />

        {(editing === 'new' || current) && (
          <BookForm
            key={editing}
            book={current && finishing ? { ...current, status: 'read' } : current}
            cover={current && data?.covers.get(current.id)}
            onClose={(m) => {
              setEditing(null);
              if (m) setMsg(m);
            }}
          />
        )}
      </main>
    </>
  );
}
