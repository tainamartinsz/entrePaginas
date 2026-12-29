import { useState } from 'react';
import type { Book, Goal } from '../db/database';
import { setGoal } from '../services/library';
import { useUrl } from './useUrl';
import { FaCheck, FaClock } from 'react-icons/fa';
import { FaRegStar, FaStar } from 'react-icons/fa6';
import { VscHeartFilled } from 'react-icons/vsc';


export type Props = { books: Book[]; covers: Map<string, Blob>; open: (b: Book) => void };
export const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const stars = (n = 0) =>
  n ? (
    <span className="grupoIconesEstrela" role="img" aria-label={`Avaliação: ${n} de 5 estrelas`}>
      {Array.from({ length: 5 }, (_, index) =>
        index < n ? (
          <FaStar
            key={index}
            className="iconeInterface iconeEstrela"
            aria-hidden="true"
          />
        ) : (
          <FaRegStar
            key={index}
            className="iconeInterface iconeEstrela"
            aria-hidden="true"
          />
        )
      )}
    </span>
  ) : null;
export const readIn = (books: Book[], prefix: string) =>
  books.filter((b) => b.status === 'read' && b.finishedOn?.startsWith(prefix));
export const date = (s = '') => s.split('-').reverse().join('/');

export function Cover({ book, blob }: { book: Book; blob?: Blob }) {
  const url = useUrl(blob);
  const read = book.status === 'read';
  return (
    <span className="capaLivro" style={url ? { backgroundImage: `url(${url})` } : undefined}>
      {!url && book.title}
      <span
        className={read ? 'marcadorLeitura marcadorLido' : 'marcadorLeitura'}
        title={read ? 'Lido' : 'Não lido'}
        aria-label={read ? 'Lido' : 'Não lido'}
      >
        {read ? (
          <FaCheck className="iconeInterface iconeStatusLeitura" aria-hidden="true" />
        ) : (
          <FaClock className="iconeInterface iconeStatusLeitura" aria-hidden="true" />
        )}
      </span>
    </span>
  );
}
export function Shelf({ books, covers, open }: Props) {
  return (
    <div className="estanteLivros">
      {books.map((b) => (
        <button
          id={`btnLivroEstante-${b.id}`}
          className="btnLivroEstante"
          key={b.id}
          title={`${b.title}, ${b.authors}. ${b.genres.join(', ')}`}
          onClick={() => open(b)}
        >
          <span className="nichoEstante">
            <Cover book={b} blob={covers.get(b.id)} />
          </span>

          <span className="informacoesLivro">
            <strong>
              {b.title}{' '}
              {b.favorite && (
                <VscHeartFilled
                  className="iconeInterface iconeFavorito"
                  aria-label="Favorito"
                />
              )}
            </strong>
            {stars(b.rating)}
          </span>
        </button>
      ))}
    </div>
  );
}

export function Meta({ books, goals, year }: { books: Book[]; goals: Goal[]; year: number }) {
  const target = goals.find((g) => g.year === year)?.target ?? 0;
  const done = readIn(books, `${year}`).length;
  const [value, setValue] = useState('');
  const pct = target ? Math.round((done / target) * 100) : 0;

  return (
    <section className="secaoMetaLeitura">

      {/* LADO ESQUERDO: progresso */}
      <div className="conteudoProgresso">

      <div className="infoProgresso">
        <h2>
          {target ? (
            <>
              <strong><em>{pct}%</em></strong> do desafio literário cumprido
            </>
          ) : (
            'Defina seu desafio literário'
          )}
        </h2>

        {target > 0 && (
          <small>
            {'('}{done} de {target} livros.{' '}
            {done < target ? `Faltam ${target - done})` : 'Meta alcançada.'}
          </small>
        )}
      </div>

        <div className="barraProgresso">
          <i style={{ width: `${Math.min(pct, 100)}%` }} />
        </div>

      </div>

      {/* LADO DIREITO: formulário da meta */}
      <form
        id="frmMetaLeitura"
        onSubmit={async (e) => {
          e.preventDefault();

          if (+value >= 1) {
            await setGoal(year, Math.floor(+value));
            setValue('');
          }
        }}
      >
        <h3>Defina a meta de leitura anual</h3>

        <div id="metaInpBtn">
          <input
            id="inpMetaLeitura"
            className="inpMetaLeitura"
            type="number"
            min="1"
            aria-label={`Meta de ${year}`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />

          <button
            id="btnSalvarMetaLeitura"
            className="btnPrimario btnSalvarMetaLeitura"
            type="submit"
          >
            OK
          </button>
        </div>
      </form>

    </section>
  );
}
