import React from 'react';

const CATEGORIES = [
  { id: 'all', label: '🌐 All Posts' },
  { id: 'emergency', label: '🚨 Emergency' },
  { id: 'lost', label: '🔑 Lost & Found' },
  { id: 'internship', label: '💼 Internships' },
  { id: 'event', label: '🎉 Events' },
  { id: 'announcement', label: '📢 Announcements' },
  { id: 'scholarship', label: '🎓 Scholarships' },
  { id: 'local_issue', label: '🚧 Local Issues' },
  { id: 'other', label: '📌 Other' },
];

export const CategoryFilter = ({ selected, onSelect }) => {
  return (
    <div className="filter-chips">
      {CATEGORIES.map((cat) => (
        <button
          key={cat.id}
          className={`chip ${selected === cat.id ? 'active' : ''}`}
          onClick={() => onSelect(cat.id)}
          type="button"
        >
          {cat.label}
        </button>
      ))}
    </div>
  );
};
