import './style.css'
import { defineVaporSSRCustomElement } from 'vue'
import HelloWorld from './components/hello-world.vue'

customElements.define(
	'hello-world',
	defineVaporSSRCustomElement(HelloWorld, { styles: [], shadowRoot: true }  ),
)
