import {benchmark} from './experiment.mjs'
self.onmessage=e=>self.postMessage({result:benchmark(e.data,progress=>self.postMessage({progress}))})
