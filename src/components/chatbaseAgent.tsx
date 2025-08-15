"use client";

import Script from "next/script";

const ENABLED = process.env.NEXT_PUBLIC_CHATBASE_ENABLED !== "false";

const CHATBASE_SNIPPET = `
(function(){
  if(!window.chatbase||window.chatbase("getState")!=="initialized"){
    window.chatbase=(...arguments)=>{
      if(!window.chatbase.q){window.chatbase.q=[]}
      window.chatbase.q.push(arguments)
    };
    window.chatbase=new Proxy(window.chatbase,{
      get(target,prop){
        if(prop==="q"){return target.q}
        return(...args)=>target(prop,...args)
      }
    })
  }
  const onLoad=function(){
    const script=document.createElement("script");
    script.src="https://www.chatbase.co/embed.min.js";
    script.id="BQm5hcxWulqECGLiv7RCn";
    script.domain="www.chatbase.co";
    document.body.appendChild(script)
  };
  if(document.readyState==="complete"){
    onLoad()
  }else{
    window.addEventListener("load",onLoad)
  }
})();
`;

export default function ChatbaseAgent() {
  if (!ENABLED) return null;

  return (
    <Script
      id="chatbase-embed"
      strategy="afterInteractive"
      // on laisse Chatbase exécuter son script exactement tel quel
      dangerouslySetInnerHTML={{ __html: CHATBASE_SNIPPET }}
    />
  );
}
