import { registerRootComponent } from 'expo';

// Must be imported at startup so iOS can find the task when it wakes the app in the background.
import './src/background/backgroundRefresh';
import App from './App';

registerRootComponent(App);
