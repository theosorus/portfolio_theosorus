import { useTranslation } from 'react-i18next';

export const useCV = () => {
  const { i18n } = useTranslation();
  const base = i18n.language?.startsWith('fr') ? 'cv_tcastillo_fr' : 'resume_tcastillo_en';
  const fileName = `${base}.pdf`;
  const path = `/cv/${fileName}`;
  // First page in miniature, made from the PDF (see public/cv).
  const thumb = `/cv/${base}.webp`;

  const download = () => {
    const link = document.createElement('a');
    link.href = path;
    link.download = fileName;
    link.click();
  };

  const view = () => window.open(path, '_blank', 'noopener,noreferrer');

  return { download, view, path, fileName, thumb };
};
