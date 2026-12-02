import type { Preview } from '@storybook/react-vite';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setupStore } from '../src/app/store';
import '../src/styles/global.css';

const preview: Preview = {
  parameters: {
    layout: 'padded',
    backgrounds: { disable: true },
    controls: { matchers: { color: /(background|color)$/i } },
  },
  decorators: [
    (Story) => (
      <Provider store={setupStore()}>
        <MemoryRouter>
          <div style={{ maxWidth: 720 }}>
            <Story />
          </div>
        </MemoryRouter>
      </Provider>
    ),
  ],
};

export default preview;
