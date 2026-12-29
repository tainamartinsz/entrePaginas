import type { ReactNode } from 'react';
import type { readBackup } from '../services/backup';

type PageBannerProps = {
  title: ReactNode;
  children?: ReactNode;
};

type BackupData = Awaited<ReturnType<typeof readBackup>>;

type LibraryFooterProps = {
  bookCount: number;
  pending?: BackupData;
  onExport: () => void;
  onChoose: (input: HTMLInputElement) => void;
  onRestore: () => void;
  onCancelRestore: () => void;
};

export function PageBanner({ title, children }: PageBannerProps) {
  return (
    <header className="cabecalhoPagina">
      <div className={`textosCabecalho${children ? ' cabecalhoComBotao' : ''}`}>
        <h1>{title}</h1>
        {children}
      </div>
      <span className="livrosDecorativos" aria-hidden="true">
        {[88, 76, 96, 64].map((height, index) => (
          <i key={index} style={{ height: `${height}%` }} />
        ))}
      </span>
    </header>
  );
}

export function LibraryFooter({
  bookCount,
  pending,
  onExport,
  onChoose,
  onRestore,
  onCancelRestore
}: LibraryFooterProps) {
  return (
    <footer className="rodapeBackup">
      <p>Exporte um backup de vez em quando para não perdê-los ou levá-los a outro aparelho.</p>

      <button id="btnExportarBackup" className="btnExportarBackup" onClick={onExport}>
        Exportar backup
      </button>

      <label htmlFor="inpArquivoBackup" className="rotuloArquivoBackup">
        Restaurar backup
      </label>

      <input
        id="inpArquivoBackup"
        type="file"
        accept=".zip"
        onChange={(event) => onChoose(event.target)}
        hidden
      />

      {pending && (
        <p role="alert">
          Substituir os {bookCount} livros atuais pelos {pending.data.books.length} do backup?
          Exporte o atual antes, se quiser guardá-lo.
          <button
            id="btnConfirmarRestauracao"
            className="btnPrimario btnConfirmarRestauracao"
            onClick={onRestore}
          >
            Substituir
          </button>
          <button
            id="btnCancelarRestauracao"
            className="btnCancelarRestauracao"
            onClick={onCancelRestore}
          >
            Cancelar
          </button>
        </p>
      )}
    </footer>
  );
}
