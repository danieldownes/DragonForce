// Mesh.h: interface for the CMesh class.
//
//////////////////////////////////////////////////////////////////////
#include <d3dx9.h>		// Direct 3D library (for all Direct 3D funtions)

//------------------------------------------------------------------------
#if !defined(AFX_MESH_H__7B19EDFF_0A72_4DE3_8B2E_B3998EDD0276__INCLUDED_)
#define AFX_MESH_H__7B19EDFF_0A72_4DE3_8B2E_B3998EDD0276__INCLUDED_

#if _MSC_VER > 1000
#pragma once
#endif // _MSC_VER > 1000

class CMesh  
{
public:
	CMesh();
	virtual ~CMesh();
	//--------------------------------------------
	HRESULT LoadMesh(LPDIRECT3DDEVICE9 g_pD3DDevice, LPCTSTR filename);
	HRESULT LoadMeshDir(LPDIRECT3DDEVICE9 g_pD3DDevice, LPCTSTR filename, LPTSTR baseDir);
	void Render(LPDIRECT3DDEVICE9 g_pD3DDevice);
    D3DXMATRIX            m_matLocal;         // The matrix of the object 
private:		
	LPD3DXMESH            m_Mesh;				// The mesh object
	D3DMATERIAL9		* m_MeshMaterials;	// Materials for the mesh
	LPDIRECT3DTEXTURE9  * m_MeshTextures;		// Textures for the mesh
	DWORD                 m_dwNumMaterials;	// Number of materials in the mesh
    //-------------------------------------- matrix 
    
};

#endif // !defined(AFX_MESH_H__7B19EDFF_0A72_4DE3_8B2E_B3998EDD0276__INCLUDED_)
