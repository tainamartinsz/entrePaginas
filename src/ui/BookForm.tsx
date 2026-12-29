
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Book } from '../db/database';
import { deleteBook, type BookInput } from '../services/books';
import { loadTexts, saveAll, type Texts } from '../services/library';
import { useUrl } from './useUrl';
import '../styles/global.css';
import { FaRegStar, FaStar } from 'react-icons/fa6';
import { RiCloseCircleFill } from 'react-icons/ri';
import { FaArrowDown, FaArrowUp } from 'react-icons/fa';
import { VscHeartFilled } from 'react-icons/vsc';

const GENRES = [
  'Romance',
  'Fantasia',
  'Ficção científica',
  'Suspense',
  'Terror',
  'Mistério',
  'Desenvolvimento pessoal',
  'Drama',
  'Clássicos',
  'Biografia',
  'Outros'
];

const TEXT_INPUT_IDS: Record<'title' | 'authors' | 'publisher' | 'isbn', string> = {
  title: 'inpTituloLivro',
  authors: 'inpAutorLivro',
  publisher: 'inpEditoraLivro',
  isbn: 'inpIsbnLivro'
};

const NUMBER_INPUT_IDS: Record<'year' | 'pages', string> = {
  year: 'inpAnoPublicacao',
  pages: 'inpQuantidadePaginas'
};

const NOTE_TEXT_IDS = {
  review: 'txtResenhaLivro',
  note: 'txtAnotacoesLivro',
  quote: 'txtFrasesFavoritasLivro'
};

export function BookForm({
  book,
  cover,
  onClose
}: {
  book?: Book;
  cover?: Blob;
  onClose: (msg?: string) => void;
}) {
  const [b, setB] = useState<BookInput>(
    book ?? { title: '', authors: '', genres: [], status: 'want', favorite: 0 }
  );

  const [image, setImage] = useState<Blob>();
  const [error, setError] = useState('');
  const dirty = useRef(false);
  const [warn, setWarn] = useState(false);
  const [monthOnly, setMonthOnly] = useState(book?.finishedOn?.length === 7);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [genresOpen, setGenresOpen] = useState(false);
  const [imageRemoved, setImageRemoved] = useState(false);

  const dialog = useRef<HTMLDialogElement>(null);
  const preview = useUrl(imageRemoved ? undefined : image ?? cover);

  const set = (p: Partial<BookInput>) => {
    dirty.current = true;
    setB((old) => ({ ...old, ...p }));
  };

  // clique no fundo: fora do retângulo da janela
  function backdrop(e: React.MouseEvent) {
    const r = dialog.current!.getBoundingClientRect();

    if (
      e.clientX >= r.left &&
      e.clientX <= r.right &&
      e.clientY >= r.top &&
      e.clientY <= r.bottom
    ) return;

    if (dirty.current && !warn) setWarn(true);
    else onClose();
  }

  const [texts, setTexts] = useState<Texts>();

  useEffect(() => {
    loadTexts(book?.id).then(setTexts);
  }, [book?.id]);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const takeImage = (f?: File) => {
    if (f?.type.startsWith('image/')) {
      dirty.current = true;
      setImage(f);
      setImageRemoved(false);
    }
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);

    try {
      await saveAll(
        b.status === 'read' ? b : { ...b, rating: undefined, finishedOn: undefined },
        texts!,
        book?.id,
        image
      );

      onClose('Livro salvo.');
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const text = (label: string, k: 'title' | 'authors' | 'publisher' | 'isbn') => (
    <label>
      {label}
      <input
        id={TEXT_INPUT_IDS[k]}
        required={k === 'title'}
        value={b[k] ?? ''}
        onChange={(e) => set({ [k]: e.target.value })}
      />
    </label>
  );

  const num = (label: string, k: 'year' | 'pages') => (
    <label>
      {label}
      <input
        id={NUMBER_INPUT_IDS[k]}
        type="number"
        min="0"
        value={b[k] ?? ''}
        onChange={(e) => set({ [k]: e.target.value ? +e.target.value : undefined })}
      />
    </label>
  );

  return (
    <dialog
      className="modalLivro"
      ref={dialog}
      onMouseDown={backdrop}
      onCancel={() => onClose()}
      onPaste={(e) => takeImage(e.clipboardData.files[0])}
    >

      <label className="favoritoLivro">
  <input
    id="inpLivroFavorito"
    type="checkbox"
    checked={!!b.favorite}
    onChange={(e) => set({ favorite: e.target.checked ? 1 : 0 })}
  />

  <span className="marcadorFavorito" aria-hidden="true">
    <VscHeartFilled className="iconeInterface iconeFavorito" />
  </span>
</label>

      <form onSubmit={submit}>

        <div className='tituloCapitulo'>
          <h3>Capítulo 1</h3>
          <h2 className='textoModal'>{book ? 'Sobre esta obra' : 'Registro literário'}</h2>
        </div>

        {warn && (
          <p role="alert">
            Há alterações não salvas. Clique fora de novo para descartar.
          </p>
        )}

        <div className="selecaoCapa">
  {preview ? (
    <>
      <img src={preview} alt="Capa escolhida" />

      <button
        type="button"
        className="btnRemoverCapa"
        aria-label="Remover imagem"
        onClick={() => {
          dirty.current = true;
          setImage(undefined);
          setImageRemoved(true);
        }}
      >
        <RiCloseCircleFill
          className="iconeInterface iconeFechar"
          aria-hidden="true"
        />
      </button>
    </>
  ) : (
    <label htmlFor="inpArquivoCapaLivro" className="dicaCapa">
      Toque para enviar um arquivo, ou cole uma imagem.
    </label>
  )}

  <input
    id="inpArquivoCapaLivro"
    type="file"
    accept="image/*"
    aria-label="Capa"
    onChange={(e) => takeImage(e.target.files?.[0])}
  />
</div>

        {text('Título', 'title')}
        {text('Autor', 'authors')}

        {/* SELEÇÃO DE GÊNEROS */}
        <div className="campoGeneros">
          <span>Gêneros</span>

          <button
            type="button"
            id="btnAbrirGeneros"
            className="btnSelecionarGeneros"
            aria-expanded={genresOpen}
            aria-controls="listaGeneros"
            onClick={() => setGenresOpen((old) => !old)}
          >
            <span>
              {b.genres.length > 0
                ? b.genres.join(', ')
                : 'Selecionar gêneros'}
            </span>

            <span aria-hidden="true">
              {genresOpen ? (
                <FaArrowUp className="iconeInterface iconeSeta" />
              ) : (
                <FaArrowDown className="iconeInterface iconeSeta" />
              )}
            </span>
          </button>

          {genresOpen && (
            <div className="listaGeneros" id="listaGeneros">
              {GENRES.map((g, i) => (
                <label key={g} className="opcaoMarcada">
                  <input
                    id={`inpGeneroLivro${i + 1}`}
                    type="checkbox"
                    checked={b.genres.includes(g)}
                    onChange={(e) =>
                      set({
                        genres: e.target.checked
                          ? [...b.genres, g]
                          : b.genres.filter((x) => x !== g)
                      })
                    }
                  />
                  {g}
                </label>
              ))}
            </div>
          )}
        </div>

        <label>
          Sinopse
          <textarea
            id="txtDescricaoLivro"
            rows={3}
            value={b.description ?? ''}
            onChange={(e) => set({ description: e.target.value })}
          />
        </label>

        {text('Editora', 'publisher')}
        {num('Número de Páginas', 'pages')}

        <label className="opcaoMarcada">
          <input
            id="inpLivroLido"
            type="checkbox"
            checked={b.status === 'read'}
            onChange={(e) => set({ status: e.target.checked ? 'read' : 'want' })}
          />
          Leitura concluída
        </label>

        {b.status === 'read' && (
          <>
            <div role="group" aria-label="Avaliação">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  id={`btnAvaliacaoLivro-${n}`}
                  className="btnEstrela"
                  key={n}
                  aria-label={`${n} estrelas`}
                  aria-pressed={b.rating === n}
                  onClick={() => set({ rating: n })}
                >
                  {n <= (b.rating ?? 0) ? (
                    <FaStar className="iconeInterface iconeEstrela" />
                  ) : (
                    <FaRegStar className="iconeInterface iconeEstrela" />
                  )}
                </button>
              ))}
            </div>

            <label>
              Data de conclusão
              <input
                id="inpDataConclusaoLivro"
                type={monthOnly ? 'month' : 'date'}
                value={b.finishedOn ?? ''}
                onChange={(e) => set({ finishedOn: e.target.value })}
              />
            </label>

          </>
        )}

        <label>
          Data de início
          <input
            id="inpDataInicioLeitura"
            type="date"
            value={b.startedOn ?? ''}
            onChange={(e) => set({ startedOn: e.target.value })}
          />
        </label>

        {texts &&
          (
            [
              ['note', 'Anotações'],
            ] as const
          ).map(([k, label]) => (
            <label key={k}>
              {label}
              <textarea
                id={NOTE_TEXT_IDS[k]}
                rows={3}
                value={texts[k]}
                onChange={(e) => {
                  dirty.current = true;
                  setTexts({ ...texts, [k]: e.target.value });
                }}
              />
            </label>
          ))}

        <p role="alert">{error}</p>

        <button
          id="btnSalvarLivro"
          className="btnPrimario btnSalvarLivro"
          disabled={busy || !texts}
        >
          Salvar livro
        </button>{' '}

        <button
          id="btnCancelarEdicaoLivro"
          type="button"
          onClick={() => onClose()}
        >
          Cancelar
        </button>{' '}

        {book && (
          <button
            id="btnExcluirLivro"
            type="button"
            onClick={async () => {
              if (!confirm) return setConfirm(true);
              await deleteBook(book.id);
              onClose('Livro excluído.');
            }}
          >
            {confirm ? 'Confirmar exclusão' : 'Excluir'}
          </button>
        )}
      </form>
    </dialog>
  );
}
