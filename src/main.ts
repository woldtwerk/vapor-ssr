import './style.css'
import { defineVaporSSRCustomElement, defineVaporCustomElement } from 'vue'
import HelloWorld from './components/hello-world.vue'

const definCE = import.meta.env.DEV
	? (...args: Parameters<typeof defineVaporCustomElement>) => defineVaporCustomElement(...args)
	: (...args: Parameters<typeof defineVaporSSRCustomElement>) => {
		return defineVaporSSRCustomElement(args[0], { ...args[1], styles: [] })
	}

customElements.define(
	'hello-world',
	definCE(HelloWorld as any) as any,
)

// document.querySelectorAll('hello-world').forEach((el) => {
// 	el.addEventListener('mouseover', () => {
// 		import('/dist/client/main.js').then((module) => {
// 			console.log('Module loaded on hover:', module)
// 		})
// 	})
// })