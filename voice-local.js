import tts from 'mespeak'
import config from 'mespeak/src/mespeak_config.json'
import us from 'mespeak/voices/en/en-us.json'
tts.loadConfig(config)
tts.loadVoice(us)
export function render(text){return tts.speak(text,{rawdata:true,speed:157,pitch:42})}
