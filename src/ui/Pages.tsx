import { useState } from 'react';
import type { Book, Goal } from '../db/database';
import { updateBook } from '../services/books';
import { toggleFavorite } from '../services/library';
import { Cover, Shelf, Meta, readIn, stars, today, type Props } from './parts';
import { PageBanner } from './Layout';
import { VscHeart, VscHeartFilled } from 'react-icons/vsc';
import { BsFillInfoCircleFill } from 'react-icons/bs';

const latest = (books: Book[]) =>
  readIn(books, '').sort((a, b) => b.finishedOn!.localeCompare(a.finishedOn!));

export function Home({ books, covers, open, goals }: Props & { goals: Goal[] }) {
  const recent = [...books].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8);
  return (
    <>
      <header className="bannerInicio">
        <h1 className="tituloBannerInicio">
          Olá, <em>leitor</em>!
        </h1>
        <blockquote className="citacaoBannerInicio">
          <p>
            “Não é o que você olha que importa, mas <em>o que você vê</em>.”
          </p>
          <cite>Henry David Thoreau</cite>
        </blockquote>
      </header>
      <Meta books={books} goals={goals} year={+today().slice(0, 4)} />
      <section className="secaoInicioLivrosRecentes">
        <h2>Últimos livros adicionados</h2>
        <Shelf books={recent} covers={covers} open={open} />
        {!books.length && <p>Adicione o primeiro livro na Biblioteca.</p>}
      </section>
    </>
  );
}

export function Readings({
  books,
  covers,
  open,
  add,
  finish
}: Props & { add: () => void; finish: (b: Book) => void }) {
  const [tab, setTab] = useState('want');
  const list =
    tab === 'fav'
      ? books.filter((b) => b.favorite)
      : tab === 'read'
        ? latest(books)
        : books.filter((b) => b.status === 'want');
  const [undo, setUndo] = useState('');
  async function toggleReadingStatus(b: Book) {
    if (b.status === 'want') return finish(b);
    if (undo !== b.id) return setUndo(b.id);
    await updateBook(b.id, { status: 'want' });
    setUndo('');
  }
  return (
    <>
      <PageBanner title="Leituras">
        <button
          id="btnAdicionarLivroLeituras"
          className="btnPrimario btnAdicionarLivro"
          onClick={add}
        >
          Adicionar livro
        </button>
      </PageBanner>
      <section className="secaoLeituras">
        <div className="linha">
          {[
            ['want', 'Quero Ler', 'btnFiltroQueroLer'],
            ['read', 'Lidos', 'btnFiltroLidos'],
            ['fav', 'Favoritos', 'btnFiltroFavoritos']
          ].map(([k, l, id]) => (
            <button
              id={id}
              key={k}
              className={`btnFiltroLeitura ${tab === k ? 'btnPrimario' : 'btnSuave'}`}
              aria-pressed={tab === k}
              onClick={() => setTab(k)}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="listaLivrosLeitura">
          {list.map((b) => (
            <article key={b.id}>
              <Cover book={b} blob={covers.get(b.id)} />
              <div>
                <strong>{b.title}</strong>
                <br />
                <small>{b.authors}</small>
                <br />
                {stars(b.rating)}
                <div className="acoesLivro">
                  <button
                    id={`btnDetalhesLivro-${b.id}`}
                    className="btnDetalhesLivro"
                    onClick={() => open(b)}
                  >
                    <BsFillInfoCircleFill
                      className="iconeInterface iconeDetalhes"
                      aria-hidden="true"
                    />
                    Sobre esta obra
                  </button>
                  <button
                    id={`btnFavoritarLivro-${b.id}`}
                    className="btnFavoritarLivro"
                    onClick={() => toggleFavorite(b.id, b.favorite)}
                  >
                    {b.favorite ? (
                      <VscHeartFilled
                        className="iconeInterface iconeFavorito"
                        aria-hidden="true"
                      />
                    ) : (
                      <VscHeart
                        className="iconeInterface iconeFavorito"
                        aria-hidden="true"
                      />
                    )}
                    Favoritar
                  </button>
                  <label>
                    <input
                      id={`inpLeituraConcluida-${b.id}`}
                      type="checkbox"
                      checked={b.status === 'read' && undo !== b.id}
                      onChange={() => toggleReadingStatus(b)}
                    />{' '}
                    Leitura concluída
                  </label>
                  {undo === b.id && (
                    <span role="alert">
                      Isso apaga a nota e a data.{' '}
                      <button
                        id={`btnConfirmarVoltaQueroLer-${b.id}`}
                        className="btnConfirmarQueroLer"
                        onClick={() => toggleReadingStatus(b)}
                      >
                        Confirmar
                      </button>{' '}
                      <button
                        id={`btnCancelarVoltaQueroLer-${b.id}`}
                        className="btnCancelarQueroLer"
                        onClick={() => setUndo('')}
                      >
                        Cancelar
                      </button>
                    </span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
        {!list.length && <p>Nenhum livro aqui ainda.</p>}
      </section>
    </>
  );
}

function Bars({ items }: { items: [string, number][] }) {
  const max = Math.max(1, ...items.map((i) => i[1]));
  return (
    <div className="graficoLeituras">
      {items.map(([k, v]) => (
        <div key={k}>
          <span>{v}</span>
          <i style={{ height: `${(v / max) * 130}px` }} />
          {k}
        </div>
      ))}
    </div>
  );
}
export function Dashboard({ books }: { books: Book[] }) {
  const now = +today().slice(0, 4);
  const [year, setYear] = useState(now);
  const read = readIn(books, '');
  const years = [...new Set([now + 1, now, ...read.map((b) => +b.finishedOn!.slice(0, 4))])].sort(
    (a, b) => b - a
  );
  const months = 'Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez'
    .split(' ')
    .map((m, i): [string, number] => [
      m,
      readIn(books, `${year}-${String(i + 1).padStart(2, '0')}`).length
    ]);
  const best = Math.max(...months.map((m) => m[1]));
  const top = (keys: (b: Book) => string[]): [string, number][] => {
    const total: Record<string, number> = {};
    readIn(books, `${year}`).forEach((b) =>
      keys(b).forEach((k) => {
        if (k) total[k] = (total[k] ?? 0) + 1;
      })
    );
    return Object.entries(total)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  };
  const Rank = ({ items }: { items: [string, number][] }) =>
    items.length ? (
      <>
        {items.map(([k, n]) => (
          <div key={k}>
            {k}: {n}
            <div className="barraProgresso">
              <i style={{ width: `${(n / items[0][1]) * 100}%` }} />
            </div>
          </div>
        ))}
      </>
    ) : (
      <p>Nada para mostrar neste ano.</p>
    );
  return (
    <>
      <PageBanner title="Dashboard do leitor" />
      <section className="secaoEstatisticasLeitura">
        <div className="linha alinharExtremos">
          <div className="indicadoresLeitura">
            {(
              [
                ['Livros lidos', read.length],
                ['Quero ler', books.length - read.length],
                ['Lidos no mês', readIn(books, today().slice(0, 7)).length]
              ] as const
            ).map(([l, n]) => (
              <p key={l}>
                <small>{l}</small>
                <b>{n}</b>
              </p>
            ))}
          </div>
          <label>
            Ano{' '}
            <select id="selAnoEstatisticas" value={year} onChange={(e) => setYear(+e.target.value)}>
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="paineisEstatisticas">
          <div>
            <h2>Leituras por mês</h2>
            <div className="cartaoEstatisticas">
              <Bars items={months} />
              {best > 0 && (
                <small>
                  Mais produtivo:{' '}
                  {months
                    .filter((m) => m[1] === best)
                    .map((m) => m[0])
                    .join(', ')}
                </small>
              )}
            </div>
          </div>
          <div>
            <h2>Histórico anual</h2>
            <div className="cartaoEstatisticas">
              <Bars
                items={years
                  .filter((y) => y <= now)
                  .reverse()
                  .map((y) => [`${y}`, readIn(books, `${y}`).length])}
              />
            </div>
          </div>
          <div>
            <h2>Gêneros preferidos</h2>
            <div className="cartaoEstatisticas">
              <Rank items={top((b) => b.genres)} />
            </div>
          </div>
          <div>
            <h2>Autores preferidos</h2>
            <div className="cartaoEstatisticas">
              <Rank items={top((b) => [b.authors.trim()])} />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
