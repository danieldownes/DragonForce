// SoundDX91.h: interface for the CSoundDX9 class.
//
//////////////////////////////////////////////////////////////////////

#include <dmusicc.h>
#include <dmusici.h>
#include <cguid.h>
#include <dxerr9.h>
#include "DMUtil.h"
#include "DXUtil.h"


#if !defined(AFX_SOUNDDX91_H__66203DA0_D03B_4D14_A7C0_B1D01DD0A6FE__INCLUDED_)
#define AFX_SOUNDDX91_H__66203DA0_D03B_4D14_A7C0_B1D01DD0A6FE__INCLUDED_

#if _MSC_VER > 1000
#pragma once
#endif // _MSC_VER > 1000
//=============================================================< CLASS MACROS >
//#define SAFE_RELEASE(pInterface) if(pInterface != NULL) {pInterface->Release(); pInterface=NULL;}
//#define SAFE_DELETE(pObject) if(pObject != NULL)        {delete pObject; pObject=NULL;}
//=============================================================< CLASS MACROS >

class CSoundDX9  
{
public:
	HRESULT Initialise(HWND hWnd);
	CSoundDX9(HWND hWnd,HINSTANCE hInst);
	virtual ~CSoundDX9();
	HRESULT SetRepeatSegmentTF( DWORD dwIndex, boolean bLooped ); // used for looping sound segments 
	HRESULT StopSegment( DWORD dwIndex );
    HRESULT PlaySegment( DWORD dwIndex );
    HRESULT SetPosition( float fXPos, float fYPos, float fZPos );
    HINSTANCE                 m_hInst;
    HWND	                  m_hWnd;
private:
	CMusicManager*            m_pMusicManager;
    CMusicSegment*            m_pMusicSegments[12];
    IDirectMusicAudioPath*    m_p3DAudiopath;
};

#endif // !defined(AFX_SOUNDDX91_H__66203DA0_D03B_4D14_A7C0_B1D01DD0A6FE__INCLUDED_)
