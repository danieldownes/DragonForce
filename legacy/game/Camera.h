#ifndef CAMERA_H

#define CAMERA_H
#include <d3dx9.h>		// Direct 3D library (for all Direct 3D funtions)
//=================================================================
// Camera - class 
//------------------------------------
//  The camer is use to view the space craft in different positions
//  1) cockpit view from the pilots position   
//  2) externeally from a satelite
//==================================================================
class Camera
{
public:
	Camera();
	~Camera();

	void pitch(float angle); // rotate on right vector
	void yaw(float angle);   // rotate on up vector
	void roll(float angle);  // rotate on look vector

	void getViewMatrix(D3DXMATRIX* V); 
	void getPosition(D3DXVECTOR3* pos); 
	void setPosition(D3DXVECTOR3* pos); 

	void Camera::walk(float units);

	void getRight(D3DXVECTOR3* right);
	void getUp(D3DXVECTOR3* up);
	void getLook(D3DXVECTOR3* look);
private:
	D3DXVECTOR3 _right;
	D3DXVECTOR3 _up;
	D3DXVECTOR3 _look;
	D3DXVECTOR3 _pos;
};
#endif // CAMERA_H