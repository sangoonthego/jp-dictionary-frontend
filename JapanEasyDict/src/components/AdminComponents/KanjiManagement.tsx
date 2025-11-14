import React, { useEffect, useState } from 'react';
import { Search, Plus, Edit2, Trash2, Save, X } from 'lucide-react';
import './Admin.css';

type Kanji = {
  id?: number;
  kanji: string;
  onyomi?: string;
  kunyomi?: string;
  meaning: string;
  strokes: number;
  jlptLevel?: number;
};

interface Props {
  level: string;
  onShowToast: (message: string) => void;
}

const API_BASE = import.meta.env.VITE_APP_API_BASE_URL;
const KANJI_ENDPOINT = import.meta.env.VITE_APP_KANJI_ENDPOINT;

const KanjiManagement: React.FC<Props> = ({ level, onShowToast }) => {
  const [kanjiList, setKanjiList] = useState<Kanji[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [newKanji, setNewKanji] = useState<Kanji>({
    kanji: '',
    onyomi: '',
    kunyomi: '',
    meaning: '',
    strokes: 0,
  });
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editItem, setEditItem] = useState<Kanji>({
    kanji: '',
    onyomi: '',
    kunyomi: '',
    meaning: '',
    strokes: 0,
  });

  useEffect(() => {
    fetchKanjiList();
  }, [level]);

  const fetchKanjiList = async () => {
    try {
      const response = await fetch(`${API_BASE}${KANJI_ENDPOINT}?jlpt_level=${level}`);
      const data = await response.json();
      setKanjiList(data);
    } catch (error) {
      console.error('Error fetching Kanji list:', error);
      onShowToast('Error loading kanji list');
    }
  };

  const handleAddKanji = async () => {
    if (!newKanji.kanji || !newKanji.meaning) {
      onShowToast('Please fill all required fields');
      return;
    }

    try {
      const response = await fetch(`${API_BASE}${KANJI_ENDPOINT}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newKanji, jlptLevel: Number(level) }),
      });

      const data: Kanji = await response.json();
      setKanjiList(prev => [...prev, data]);
      setNewKanji({ kanji: '', onyomi: '', kunyomi: '', meaning: '', strokes: 0 });
      setShowAddForm(false);
      onShowToast('✓ Kanji added successfully');
    } catch (error) {
      console.error('Error adding Kanji:', error);
      onShowToast('Error adding kanji');
    }
  };

  const startEditing = (index: number) => {
    setEditingIndex(index);
    setEditItem({ ...kanjiList[index] });
  };

  const saveEdit = async () => {
    if (editingIndex === null || !editItem.id) return;

    if (!editItem.kanji || !editItem.meaning) {
      onShowToast('Please fill all required fields');
      return;
    }

    try {
      const response = await fetch(`${API_BASE}${KANJI_ENDPOINT}/${editItem.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editItem),
      });

      const updatedKanji = await response.json();
      const updatedList = [...kanjiList];
      updatedList[editingIndex] = updatedKanji;
      setKanjiList(updatedList);
      setEditingIndex(null);
      onShowToast('✓ Kanji updated successfully');
    } catch (error) {
      console.error('Error updating Kanji:', error);
      onShowToast('Error updating kanji');
    }
  };

  const cancelEdit = () => setEditingIndex(null);

  const handleDeleteKanji = async (id?: number) => {
    if (!id) return;

    try {
      await fetch(`${API_BASE}${KANJI_ENDPOINT}/${id}`, { method: 'DELETE' });
      setKanjiList(prev => prev.filter(item => item.id !== id));
      onShowToast('✓ Kanji deleted successfully');
    } catch (error) {
      console.error('Error deleting Kanji:', error);
      onShowToast('Error deleting kanji');
    }
  };

  const filteredKanji = kanjiList.filter(
    (item) =>
      item.kanji.includes(searchTerm) ||
      item.onyomi?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.kunyomi?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.meaning.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="admin-kanji-container">
      {/* Header & Controls */}
      <div className="admin-kanji-header">
        <h2 className="admin-kanji-title">Kanji Management - {level}</h2>
        <div className="admin-kanji-controls">
          <div className="admin-search-container">
            <input
              type="text"
              placeholder="Search kanji, words"
              className="admin-search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Search className="admin-search-icon" />
          </div>
          <button
            className="admin-add-button"
            onClick={() => setShowAddForm(!showAddForm)}
          >
            <Plus className="admin-add-icon" />
            <span>{showAddForm ? 'Cancel' : 'Add Kanji'}</span>
          </button>
        </div>
      </div>

      {/* Add Kanji Form */}
      {showAddForm && (
        <div className="admin-add-form admin-animate-fadeIn">
          <h3 className="admin-add-form-title">Add New Kanji</h3>
          <div className="admin-form-grid">
            {['kanji','onyomi','kunyomi','meaning'].map(field => (
              <div key={field} className="admin-form-field">
                <label className="admin-form-label">{field.charAt(0).toUpperCase() + field.slice(1)}</label>
                <input
                  type="text"
                  className="admin-form-input"
                  value={(newKanji as any)[field]}
                  onChange={(e) => setNewKanji({ ...newKanji, [field]: e.target.value })}
                />
              </div>
            ))}
            <div className="admin-form-field">
              <label className="admin-form-label">Strokes</label>
              <input
                type="number"
                className="admin-form-input"
                value={newKanji.strokes}
                onChange={(e) => setNewKanji({ ...newKanji, strokes: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="admin-form-actions">
            <button className="admin-save-button" onClick={handleAddKanji}>
              <Save className="admin-save-icon" /> <span>Save Kanji</span>
            </button>
          </div>
        </div>
      )}

      {/* Kanji List Table */}
      <div className="admin-kanji-table-container">
        <table className="admin-kanji-table">
          <thead>
            <tr className="admin-table-header">
              <th>Kanji</th>
              <th>Onyomi</th>
              <th>Kunyomi</th>
              <th>Meaning</th>
              <th>Strokes</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredKanji.length === 0 ? (
              <tr>
                <td colSpan={6} className="admin-empty-message">
                  {searchTerm ? 'No kanji found matching your search' : 'No kanji in this level yet'}
                </td>
              </tr>
            ) : (
              filteredKanji.map((item, index) => (
                <tr key={item.id ?? index} className="admin-table-row">
                  {editingIndex === index ? (
                    <>
                      {['kanji','onyomi','kunyomi','meaning'].map(field => (
                        <td key={field} className="admin-table-cell">
                          <input
                            type="text"
                            className="admin-edit-input"
                            value={(editItem as any)[field] || ''}
                            onChange={(e) => setEditItem({ ...editItem, [field]: e.target.value })}
                          />
                        </td>
                      ))}
                      <td className="admin-table-cell">
                        <input
                          type="number"
                          className="admin-edit-input"
                          value={editItem.strokes}
                          onChange={(e) => setEditItem({ ...editItem, strokes: Number(e.target.value) })}
                        />
                      </td>
                      <td className="admin-table-actions">
                        <button className="admin-action-button save" onClick={saveEdit}>
                          <Save className="admin-action-icon" />
                        </button>
                        <button className="admin-action-button cancel" onClick={cancelEdit}>
                          <X className="admin-action-icon" />
                        </button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td>{item.kanji}</td>
                      <td>{item.onyomi || '-'}</td>
                      <td>{item.kunyomi || '-'}</td>
                      <td>{item.meaning}</td>
                      <td>{item.strokes}</td>
                      <td className="admin-table-actions">
                        <button className="admin-action-button edit" onClick={() => startEditing(index)}>
                          <Edit2 className="admin-action-icon" />
                        </button>
                        <button className="admin-action-button delete" onClick={() => handleDeleteKanji(item.id)}>
                          <Trash2 className="admin-action-icon" />
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default KanjiManagement;
