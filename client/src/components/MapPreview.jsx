import React, { useState } from 'react';
import { Map } from './Map.jsx';
import { MapPin, Compass, Maximize2, Minimize2, Radio } from 'lucide-react';

export const MapPreview = ({ posts = [] }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <section id="map-view" style={{ margin: '48px 0' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <span className="eyebrow">
            <Radio size={13} color="var(--accent-primary)" />
            <span>GEOSPATIAL RADAR</span>
          </span>
          <h2 className="heading-md" style={{ margin: '4px 0 0 0' }}>
            Live Community Map
          </h2>
          <p className="body-muted" style={{ margin: '4px 0 0 0' }}>
            Explore verified signals, reports, and opportunities by geographic proximity.
          </p>
        </div>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="btn btn-secondary btn-sm"
          id="btn-toggle-map-expand"
        >
          {isExpanded ? (
            <>
              <Minimize2 size={14} />
              <span>Compact View</span>
            </>
          ) : (
            <>
              <Maximize2 size={14} />
              <span>Expand Map</span>
            </>
          )}
        </button>
      </div>

      <Map
        posts={posts}
        height={isExpanded ? '640px' : '420px'}
        fullControls={true}
      />
    </section>
  );
};
