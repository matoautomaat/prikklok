"""colours as the eye sees them"""
import numpy as np
def lin(c): c=np.asarray(c,'f4')/255; return np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
def srgb(l): l=np.clip(l,0,1); return np.where(l<.0031308,l*12.92,1.055*l**(1/2.4)-.055)*255
def lab(c):
    l=lin(c); M=np.array([[.4122,.5363,.0515],[.2119,.6807,.1074],[.0883,.2817,.63]],'f4'); q=np.cbrt(np.maximum(l@M.T,0)); K=np.array([[.2105,.7936,-.0041],[1.978,-2.4286,.4506],[.0259,.7828,-.8087]],'f4'); return q@K.T
def unlab(o):
    K=np.linalg.inv(np.array([[.2105,.7936,-.0041],[1.978,-2.4286,.4506],[.0259,.7828,-.8087]])); M=np.linalg.inv(np.array([[.4122,.5363,.0515],[.2119,.6807,.1074],[.0883,.2817,.63]])); q=(np.asarray(o)@K.T)**3; return srgb(q@M.T)
