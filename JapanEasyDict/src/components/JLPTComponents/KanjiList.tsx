import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import './JLPT.css';

interface KanjiItem {
  kanji: string;
  onyomi?: string;
  kunyomi?: string;
  meaning: string;
}

const ITEMS_PER_PAGE = 25;
const MAX_VISIBLE_PAGES = 10;

// ✅ Lấy biến môi trường chuẩn Vite
const API_BASE = import.meta.env.VITE_API_BASE_URL;
const KANJI_ENDPOINT = import.meta.env.VITE_KANJI_ENDPOINT;

const KanjiList: React.FC = () => {
  const { level } = useParams<{ level: string }>();
  const [kanjiList, setKanjiList] = useState<KanjiItem[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);

  const normalizedLevel = level?.toUpperCase();
  const numericLevel = normalizedLevel ? parseInt(normalizedLevel.replace('N', ''), 10) : NaN;

  useEffect(() => {
    const fetchKanji = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${API_BASE}${KANJI_ENDPOINT}?jlpt_level=${numericLevel}`);
        if (!response.ok) throw new Error('Failed to fetch kanji');
        const data: KanjiItem[] = await response.json();
        setKanjiList(data);
      } catch (error) {
        console.error('Error fetching kanji:', error);
      } finally {
        setLoading(false);
      }
    };

    if (!isNaN(numericLevel)) {
      fetchKanji();
    }
  }, [numericLevel]);

  const totalPages = Math.ceil(kanjiList.length / ITEMS_PER_PAGE);
  const validatedCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const startIndex = (validatedCurrentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentKanji = kanjiList.slice(startIndex, endIndex);

  const handlePageChange = (pageNumber: number) => {
    const newPage = Math.min(Math.max(1, pageNumber), totalPages);
    setCurrentPage(newPage);
  };

  const getPageNumbers = (): (number | '...')[] => {
    const pageNumbers: (number | '...')[] = [];
    let startPage = Math.max(1, validatedCurrentPage - Math.floor(MAX_VISIBLE_PAGES / 2));
    let endPage = Math.min(totalPages, startPage + MAX_VISIBLE_PAGES - 1);

    if (endPage - startPage + 1 < MAX_VISIBLE_PAGES) {
      startPage = Math.max(1, endPage - MAX_VISIBLE_PAGES + 1);
    }

    if (startPage > 1) {
      pageNumbers.push(1);
      if (startPage > 2) pageNumbers.push('...');
    }

    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(i);
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) pageNumbers.push('...');
      pageNumbers.push(totalPages);
    }

    return pageNumbers;
  };

  return (
    <div className="kanji-list-container">
      <h1 className="jlpt-title">JLPT {normalizedLevel} - Kanji List</h1>

      {loading ? (
        <p>Page is loading...</p>
      ) : (
        <>
          <div className="kanji-list-pagination">
            {currentKanji.map((kanji, index) => (
              <div key={index} className="kanji-item">
                <div className="kanji-character">{kanji.kanji}</div>
                <div className="kanji-details">
                  <div className="kanji-list-reading">
                    <p><b>On: </b>{kanji.onyomi || '-'}</p>
                    <p><b>Kun: </b>{kanji.kunyomi || '-'}</p>
                  </div>
                  <div className="kanji-meaning">{kanji.meaning}</div>
                </div>
              </div>
            ))}
          </div>

          {kanjiList.length > 0 && (
            <div className="pagination">
              {validatedCurrentPage > 1 && (
                <button className="pagination-button" onClick={() => handlePageChange(validatedCurrentPage - 1)}>
                  Previous
                </button>
              )}

              <div className="page-numbers">
                {getPageNumbers().map((pageNumber, index) => (
                  <React.Fragment key={index}>
                    {pageNumber === '...' ? (
                      <span className="pagination-ellipsis">...</span>
                    ) : (
                      <button
                        className={`pagination-button ${pageNumber === validatedCurrentPage ? 'active' : ''}`}
                        onClick={() => handlePageChange(pageNumber as number)}
                      >
                        {pageNumber}
                      </button>
                    )}
                  </React.Fragment>
                ))}
              </div>

              {validatedCurrentPage < totalPages && (
                <button className="pagination-button" onClick={() => handlePageChange(validatedCurrentPage + 1)}>
                  Next
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default KanjiList;
