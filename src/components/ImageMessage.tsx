import React, { useState, useEffect } from 'react';
import { Box, Text } from 'ink';
import { renderImage, isImagePath } from '../imageRenderer.js';

export default function ImageMessage({ path, maxWidth = 25 }) {
  const [imageLines, setImageLines] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadImage() {
      if (!path || !isImagePath(path)) {
        setLoading(false);
        setError(true);
        return;
      }

      try {
        const result = await renderImage(path, maxWidth, 10);
        if (mounted) {
          if (result) {
            setImageLines(result.lines);
          } else {
            setError(true);
          }
          setLoading(false);
        }
      } catch {
        if (mounted) {
          setError(true);
          setLoading(false);
        }
      }
    }

    loadImage();
    return () => { mounted = false; };
  }, [path, maxWidth]);

  if (loading) {
    return <Text dimColor>loading image...</Text>;
  }

  if (error || !imageLines) {
    return <Text dimColor>📷 [image]</Text>;
  }

  return (
    <Box flexDirection="column">
      {imageLines.map((line, i) => (
        <Text key={i}>{line}</Text>
      ))}
    </Box>
  );
}
