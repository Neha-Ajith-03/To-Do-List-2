import React, { useState } from 'react';

const TodoItem = ({ todo, onToggle, onDelete, onEdit }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(todo.text);
  const [isLoading, setIsLoading] = useState(false);

  const handleEdit = async () => {
    if (isEditing && editText.trim() && editText.trim() !== todo.text) {
      setIsLoading(true);
      try {
        await onEdit(todo._id, editText.trim());
        setIsEditing(false);
      } finally {
        setIsLoading(false);
      }
    } else {
      setIsEditing(!isEditing);
    }
  };

  const handleCancel = () => {
    setEditText(todo.text);
    setIsEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleEdit();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  const handleToggle = async () => {
    setIsLoading(true);
    try {
      await onToggle(todo._id);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    setIsLoading(true);
    try {
      await onDelete(todo._id);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`todo-item ${todo.completed ? 'completed' : ''} ${isLoading ? 'loading' : ''}`}>
      <input
        type="checkbox"
        checked={todo.completed}
        onChange={handleToggle}
        className="todo-checkbox"
        disabled={isLoading}
      />
      
      {isEditing ? (
        <input
          type="text"
          value={editText}
          onChange={(e) => setEditText(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleEdit}
          className="edit-input"
          autoFocus
          maxLength={100}
          disabled={isLoading}
        />
      ) : (
        <span 
          className="todo-text"
          onDoubleClick={() => !todo.completed && !isLoading && setIsEditing(true)}
        >
          {todo.text}
        </span>
      )}

      <div className="todo-actions">
        {!isEditing && !todo.completed && !isLoading && (
          <button 
            onClick={() => setIsEditing(true)}
            className="edit-button"
            title="Edit task"
          >
            ✏️
          </button>
        )}
        <button 
          onClick={handleDelete}
          className="delete-button"
          title="Delete task"
          disabled={isLoading}
        >
          {isLoading ? '⏳' : '🗑️'}
        </button>
      </div>
    </div>
  );
};

export default TodoItem;
