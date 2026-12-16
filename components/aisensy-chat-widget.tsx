import Script from "next/script"

const AISENSY_WIDGET_ID = "SIG-oVhpDI13I3"

// AiSensy website chat button + tracking. Mounted once in the root layout (every page).
export function AisensyChatWidget() {
  return (
    <Script id="aisensy-chat-widget" strategy="afterInteractive">
      {`
        window.AisensyConfig = { baseUrl: 'https://backend.aisensy.com' };
        !function(a,i,s,e){a.Aisensy=a.Aisensy||{q:[],init:function(){this.q.push(['init'].concat([].slice.call(arguments)))},track:function(){this.q.push(['track'].concat([].slice.call(arguments)))}};
        var d=i.createElement(s);d.async=1;d.src=e;var f=i.getElementsByTagName(s)[0];f.parentNode.insertBefore(d,f);
        }(window,document,'script','https://d1fviw7lxswn81.cloudfront.net/system/aisensy.min.js');
        Aisensy.init('${AISENSY_WIDGET_ID}');
      `}
    </Script>
  )
}
