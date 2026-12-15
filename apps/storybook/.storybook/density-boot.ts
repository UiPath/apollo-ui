// The first import of the preview: it applies the stored toolbar density before the apollo-react
// Material theme module loads, because the theme reads the host density when its module loads.
import { applyStoredDensity } from '../../../packages/apollo-wind/.storybook/density';

applyStoredDensity();
