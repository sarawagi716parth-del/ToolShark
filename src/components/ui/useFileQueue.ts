import { useCallback, useEffect, useRef, useState } from 'react';
import type { QueuedFileItem } from './FileQueue';

function revokeItemUrls(item: QueuedFileItem) {
  if (item.previewUrl) {
    URL.revokeObjectURL(item.previewUrl);
  }
  if (item.resultUrl) {
    URL.revokeObjectURL(item.resultUrl);
  }
}

export function useFileQueue() {
  const [items, setItems] = useState<QueuedFileItem[]>([]);
  const itemsRef = useRef<QueuedFileItem[]>([]);
  itemsRef.current = items;
  const counterRef = useRef(0);

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        revokeItemUrls(item);
      }
    };
  }, []);

  const addFiles = useCallback(
    (files: File[], createPreview = true): QueuedFileItem[] => {
      const added: QueuedFileItem[] = files.map((file) => {
        counterRef.current += 1;
        return {
          id: `file-${Date.now()}-${counterRef.current}`,
          file,
          previewUrl: createPreview ? URL.createObjectURL(file) : null,
          status: 'waiting',
        };
      });
      setItems((prev) => [...prev, ...added]);
      return added;
    },
    []
  );

  const updateItem = useCallback(
    (id: string, patch: Partial<QueuedFileItem>) => {
      setItems((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          if (
            patch.resultUrl &&
            item.resultUrl &&
            patch.resultUrl !== item.resultUrl
          ) {
            URL.revokeObjectURL(item.resultUrl);
          }
          if (patch.resultBlob && !patch.resultUrl) {
            if (item.resultUrl) URL.revokeObjectURL(item.resultUrl);
            return {
              ...item,
              ...patch,
              resultUrl: URL.createObjectURL(patch.resultBlob),
            };
          }
          return { ...item, ...patch };
        })
      );
    },
    []
  );

  const removeItem = useCallback((id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) {
        revokeItemUrls(target);
      }
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  const clearAll = useCallback(() => {
    setItems((prev) => {
      for (const item of prev) {
        revokeItemUrls(item);
      }
      return [];
    });
  }, []);

  return {
    items,
    addFiles,
    updateItem,
    removeItem,
    clearAll,
  };
}
