import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, Download, PlayCircle, Eye, EyeOff } from 'lucide-react';
import html2pdf from 'html2pdf.js';
import './VocabularyList.css';

// ✅ Biến môi trường từ Vite
const API_BASE = import.meta.env.VITE_API_BASE_URL as string;
const VOCABULARY_ENDPOINT = import.meta.env.VITE_VOCABULARY_ENDPOINT || '/words/jlpt';
const KANJI_ENDPOINT = import.meta.env.VITE_KANJI_ENDPOINT || '/kanji';

interface VocabularyItem {
  word: string;
  reading?: string;
  meaning: string;
  example?: string;
}

interface Category {
  name: string; // 'Vocabulary' hoặc 'Kanji'
}

interface VocabularyListProps {
  category: Category;
  level?: string;
  data?: VocabularyItem[];
  onBack?: () => void;
  onStartFlashcards?: (items: VocabularyItem[]) => void;
  onExportPDF?: (items: VocabularyItem[]) => void;
}

const VocabularyList: React.FC<VocabularyListProps> = ({
  category,
  level,
  data = [],
  onBack,
  onStartFlashcards,
  onExportPDF
}) => {
  const { level: urlLevel } = useParams<{ level: string }>();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [showMeaning, setShowMeaning] = useState(true);
  const [selectedItems, setSelectedItems] = useState<number[]>([]);
  const [kanjiList, setKanjiList] = useState<VocabularyItem[]>(data);
  const [loading, setLoading] = useState(true);

  const normalizedLevel = (urlLevel || level)?.toUpperCase();
  const numericLevel = normalizedLevel ? parseInt(normalizedLevel.replace('N', ''), 10) : NaN;

  useEffect(() => {
    const fetchData = async () => {
      if (isNaN(numericLevel)) {
        setKanjiList(data);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        let apiData: VocabularyItem[] = [];

        if (category.name === 'Vocabulary') {
          const response = await fetch(`${API_BASE}${VOCABULARY_ENDPOINT}?jlpt_level=${numericLevel}`);
          if (!response.ok) throw new Error('Failed to fetch vocabulary');
          const json = await response.json();
          apiData = json.map((word: any) => ({
            word: word.word,
            reading: word.reading || '',
            meaning: word.meaning || '',
            example: word.example || ''
          }));
        } else {
          const response = await fetch(`${API_BASE}${KANJI_ENDPOINT}?jlpt_level=${numericLevel}`);
          if (!response.ok) throw new Error('Failed to fetch kanji');
          const json = await response.json();
          apiData = json.map((kanji: any) => ({
            word: kanji.kanji,
            reading: `${kanji.onyomi || ''}${kanji.onyomi && kanji.kunyomi ? ', ' : ''}${kanji.kunyomi || ''}`,
            meaning: kanji.meaning,
            example: kanji.example || ''
          }));
        }

        setKanjiList(apiData);
      } catch (err) {
        console.error('Error fetching data:', err);
        setKanjiList(data);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [numericLevel, data, category.name]);

  const filteredData = kanjiList.filter(item =>
    item.word.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.meaning.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.reading && item.reading.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleSelectItem = (index: number) => {
    setSelectedItems(prev =>
      prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
    );
  };

  const handleSelectAll = () => {
    if (selectedItems.length === filteredData.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(filteredData.map((_, i) => i));
    }
  };

  const handleExportSelected = () => {
    const selectedData = selectedItems.map(i => filteredData[i]);
    const element = document.createElement('div');
    element.style.fontFamily = 'Arial, sans-serif';
    element.style.padding = '15mm';
    element.style.width = '180mm';
    element.style.minHeight = '267mm';
    element.style.fontSize = '14px';

    const style = document.createElement('style');
    style.textContent = `
      @layer base {
        table { width: 100%; border-collapse: collapse; break-inside: avoid; margin: 20px 0; }
        th, td { border: 1px solid #000; padding: 12px; text-align: left; break-inside: avoid; line-height: 1.5; }
        tr { break-inside: avoid; break-after: auto; }
        th { background-color: #f0f0f0; font-weight: bold; font-size: 16px; }
      }
    `;
    element.appendChild(style);

    const title = document.createElement('h1');
    title.textContent = `${category.name} - JLPT ${normalizedLevel}`;
    title.style.textAlign = 'center';
    title.style.marginBottom = '20px';
    title.style.fontSize = '18px';
    element.appendChild(title);

    const table = document.createElement('table');
    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    ['Word', 'Reading', 'Meaning'].forEach(text => {
      const th = document.createElement('th');
      th.textContent = text;
      headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    selectedData.forEach(item => {
      const row = document.createElement('tr');
      [item.word, item.reading || '-', item.meaning || '-'].forEach(text => {
        const td = document.createElement('td');
        td.textContent = text;
        row.appendChild(td);
      });
      tbody.appendChild(row);
    });
    table.appendChild(tbody);
    element.appendChild(table);

    html2pdf().from(element).set({
      margin: [15, 15],
      filename: `${category.name}_JLPT_${normalizedLevel}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }).save();

    onExportPDF?.(selectedData);
  };

  const handleFlashcardsSelected = () => {
    const selectedData = selectedItems.map(i => filteredData[i]);
    navigate(`/flashcards/${normalizedLevel}`, { state: { selectedData } });
    onStartFlashcards?.(selectedData);
  };

  return (
    <div className="VocabularyList-container">
      <div className="VocabularyList-content">
        {/* Header */}
        <div className="VocabularyList-header">
          <button onClick={onBack} className="VocabularyList-back-button">
            <ArrowLeft size={20} /><span>Return</span>
          </button>
          <div className="VocabularyList-title-section">
            <h1 className="VocabularyList-title">{category.name} - JLPT {normalizedLevel}</h1>
            <p className="VocabularyList-subtitle">
              {loading ? 'Loading...' : `${filteredData.length} / ${kanjiList.length} Items`}
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="VocabularyList-controls">
          <div className="VocabularyList-search-section">
            <div className="VocabularyList-search-box">
              <Search size={20} className="VocabularyList-search-icon" />
              <input
                type="text"
                placeholder={category.name === 'Vocabulary' ? 'Search Word...' : 'Search Kanji...'}
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="VocabularyList-search-input"
              />
            </div>
            <div className="VocabularyList-view-controls">
              <button onClick={() => setShowMeaning(!showMeaning)} className="VocabularyList-toggle-button">
                {showMeaning ? <EyeOff size={18} /> : <Eye size={18} />}
                <span>{showMeaning ? 'Hide Meanings' : 'Show Meanings'}</span>
              </button>
            </div>
          </div>

          <div className="VocabularyList-action-section">
            <div className="VocabularyList-selection-info">
              <button onClick={handleSelectAll} className="VocabularyList-select-all">
                {selectedItems.length === filteredData.length ? 'Deselect All' : 'Select All'}
              </button>
              {selectedItems.length > 0 && <span className="VocabularyList-selected-count">Selected: {selectedItems.length}</span>}
            </div>

            {selectedItems.length > 0 && (
              <div className="VocabularyList-action-buttons">
                <button onClick={handleFlashcardsSelected} className="VocabularyList-action-button flashcard">
                  <PlayCircle size={18} /><span>Flashcard</span>
                </button>
                <button onClick={handleExportSelected} className="VocabularyList-action-button export">
                  <Download size={18} /><span>Generate PDF</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="VocabularyList-empty"><p>Give me a minute...</p></div>
        ) : (
          <div className="VocabularyList-grid">
            {filteredData.map((item, index) => (
              <div
                key={index}
                className={`VocabularyList-item ${selectedItems.includes(index) ? 'selected' : ''}`}
                onClick={() => handleSelectItem(index)}
              >
                <div className="VocabularyList-item-checkbox">
                  <input type="checkbox" checked={selectedItems.includes(index)} readOnly className="VocabularyList-checkbox" />
                </div>
                <div className="VocabularyList-item-content">
                  <div className="VocabularyList-word-section">
                    <div className="VocabularyList-word">{item.word}</div>
                    {item.reading && <div className="VocabularyList-reading">{item.reading}</div>}
                  </div>
                  {showMeaning && <div className="VocabularyList-meaning">{item.meaning}</div>}
                  {item.example && <div className="VocabularyList-example"><strong>Example:</strong> {item.example}</div>}
                </div>
              </div>
            ))}
          </div>
        )}

        {filteredData.length === 0 && !loading && (
          <div className="VocabularyList-empty"><p>Không tìm thấy kết quả nào cho "{searchTerm}"</p></div>
        )}
      </div>
    </div>
  );
};

export default VocabularyList;
